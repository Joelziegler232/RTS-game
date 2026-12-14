import { NextAuthOptions, Session } from 'next-auth';
import CredentialsProvider from 'next-auth/providers/credentials';
import { connect } from '@/app/libs/mongodb';
import UserModel from '@/app/models/user';
import bcrypt from 'bcryptjs';
import { JWT } from 'next-auth/jwt';
import { createGuest } from '@/app/libs/guests';
import { kindOf } from '@/app/libs/players';

interface ExtendedJWT extends JWT {
  user?: {
    id: string;
    email: string;
    name: string;
    profilePicture?: string | null;
  };
}
// configuracionpara iniciooo de sesión con credenciales
export const authOptions: NextAuthOptions = {
  providers: [
    CredentialsProvider({
      name: 'Credentials',
      credentials: {
        email: { label: 'Email', type: 'email', placeholder: 'jsmith@example.com' },
        password: { label: 'Password', type: 'password', placeholder: '*******' },
      },
      // función de autorización para inicio de sesión 
      async authorize(credentials) {
        if (!credentials?.email || !credentials?.password) {
          throw new Error('Por favor proporciona un email y contraseña válidos');
        }

        await connect();
        const user = await UserModel.findOne({ email: String(credentials.email) })
          .select('+password +failedLoginAttempts +isLocked');

        if (!user || kindOf(user) !== 'player') throw new Error('Email o contraseña inválidos');
        if (user.isLocked) throw new Error('Tu cuenta está bloqueada');

        // verifica la contraseña comparandola con el hash almacenado
        const isValid = await bcrypt.compare(String(credentials.password), user.password);
        if (!isValid) {
          user.failedLoginAttempts = (user.failedLoginAttempts || 0) + 1;
          // bloquea al usuario despues de 3 intentos fallidos
          if (user.failedLoginAttempts >= 3) user.isLocked = true;
          await user.save();
          throw new Error('Email o contraseña inválidos');
        }

        user.failedLoginAttempts = 0;
        await user.save();

        return {
          id: user._id.toString(),
          email: user.email,
          name: user.fullname,
          profilePicture: user.profilePicture,
        };
      },
    }),
    CredentialsProvider({
      id: 'guest',
      name: 'Demo',
      credentials: {},
      async authorize(_credentials, request) {
        await connect();
        const address = String(request.headers?.['x-forwarded-for'] ?? 'local').split(',')[0].trim();
        const guest = await createGuest(address);
        return { id: guest._id.toString(), email: guest.email, name: guest.fullname, profilePicture: null };
      },
    }),
  ],

  callbacks: {
    async jwt({ token, user }: { token: ExtendedJWT; user?: any }) {
      if (user) token.user = user;
      return token;
    },

    async session({ session, token }: { session: Session; token: ExtendedJWT }) {
      if (token.user) {
        await connect();
        const freshUser = await UserModel.findById(token.user.id).select('fullname email profilePicture kind');
        // Cuenta borrada, por ejemplo una demo vencida: deja de haber sesión
        if (!freshUser) return {} as Session;
        session.user = {
          id: token.user.id,
          email: freshUser.email,
          name: freshUser.fullname,
          profilePicture: freshUser.profilePicture,
          isGuest: kindOf(freshUser) === 'guest',
        };
      }
      return session;
    },

    async redirect({ url, baseUrl }) {
      return `${baseUrl}/welcome`;
    },
  },

  pages: {
    signIn: '/login',
  },

  secret: process.env.NEXTAUTH_SECRET,
};
