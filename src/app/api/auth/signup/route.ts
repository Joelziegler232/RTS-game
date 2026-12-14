import { NextRequest, NextResponse } from "next/server";
import { connect } from "@/app/libs/mongodb";
import User from "@/app/models/user";
import UserInstance from "@/app/models/instance";
import { uploadToCloudinary } from "@/app/utils/cloudinary";
import bcrypt from "bcryptjs";
import { generateMap } from "@/app/api/mapController";
import { v4 as uuidv4 } from "uuid";
// registersss 2
export async function POST(request: NextRequest) {
  try {
    await connect();
    // se recibe el form data
    const formData = await request.formData();
    const fullname = formData.get("fullname") as string;
    const email = formData.get("email") as string;
    const password = formData.get("password") as string;
    const profilePicture = formData.get("profilePicture") as File | null;
    // validaciones básicas
    if (!fullname || !email || !password) {
      return NextResponse.json(
        { error: "Todos los campos son obligatorios" },
        { status: 400 }
      );
    }
    // validaciones 

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return NextResponse.json({ error: "Email no válido" }, { status: 400 });
    }

    if (fullname.length < 3 || fullname.length > 50) {
      return NextResponse.json(
        { error: "El nombre debe tener entre 3 y 50 caracteres" },
        { status: 400 }
      );
    }

    if (password.length < 6) {
      return NextResponse.json(
        { error: "La contraseña debe tener al menos 6 caracteres" },
        { status: 400 }
      );
    }

    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return NextResponse.json(
        { error: "El email ya está registrado" },
        { status: 400 }
      );
    }

    const nameExists = await User.findOne({
      fullname: { $regex: `^${fullname.trim()}$`, $options: "i" },
    });

    if (nameExists) {
      return NextResponse.json(
        { error: "Este nombre ya existe. ¡Elige otro!" },
        { status: 400 }
      );
    }
    //foto de perfil
    let profilePictureUrl = null;
    if (profilePicture) {
      profilePictureUrl = await uploadToCloudinary(profilePicture);
    }

    // Hashear contraseña antes de guardar
    const hashedPassword = await bcrypt.hash(password, 10);

    // crear usuario
    const user = new User({
      fullname,
      email,
      password: hashedPassword,
      profilePicture: profilePictureUrl,
      level: 1,
      obreros: 0,
    });
    await user.save();

    // generamos mapa del jugador mapsss 1
    const mapGrid = generateMap(100);
    console.log("Mapa generado para el usuario:", mapGrid[0]);

    const terrainCounts = mapGrid.flat().reduce((acc, terrain) => {
      acc[terrain] = (acc[terrain] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);
    console.log("Distribución de terrenos en signup:", terrainCounts);

    // Recursos iniciales del jugador
    const initialResources = [
      { resource: "gold", amount: 500 },
      { resource: "money", amount: 5000 },
      { resource: "food", amount: 200 },
      { resource: "lumber", amount: 200 },
      { resource: "stone", amount: 50 },
    ];

    // Crear aldeano inicial gratis (HU4)
    const initialVillager = {
      id: uuidv4(),
      type: 'villager',
      position: { x: 48, y: 48 }, // Centro del mapa
      status: 'idle',
    };

    // Generar ubicación única en el mundo (HU1)
    // Se intenta varias veces para evitar colisiones de instancia.
    let randomLocation = { x: 0, y: 0 };
    let locationFound = false;
    for (let i = 0; i < 30; i++) {
      const candidate = {
        x: Math.floor(Math.random() * 1000),
        y: Math.floor(Math.random() * 1000),
      };

      const exists = await UserInstance.exists({
        "location.x": candidate.x,
        "location.y": candidate.y,
      });

      if (!exists) {
        randomLocation = candidate;
        locationFound = true;
        break;
      }
    }

    if (!locationFound) {
      // Fallback determinista para asegurar creación aun con alta ocupación.
      const seed = Number(String(user._id).slice(-6)) || Date.now();
      randomLocation = {
        x: seed % 1000,
        y: Math.floor(seed / 7) % 1000,
      };
    }

    // se crea la instancia del jugador
    const userInstance = new UserInstance({
      userId: user._id,
      location: randomLocation,
      resources: initialResources,
      buildings: [],
      units: [initialVillager],
      aumentadores: [],
      map: {
        grid: mapGrid,
        createdAt: new Date(),
      },
      population: { villagers: 1, maxPopulation: 5 },
      level: 1,
    });
    // se guarda en mongodb
    await userInstance.save();

    console.log("Instancia de usuario guardada con mapa, primera fila:", userInstance.map.grid[0]);

    return NextResponse.json({ email: user.email }, { status: 201 });
  } catch (error: any) {
    console.error("Error en el registro:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}