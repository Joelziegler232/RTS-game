// Inbox.tsx
import React, { useEffect, useState } from 'react';
import { Card, CardHeader, CardTitle, CardContent, CardFooter } from '@/app/edificios/components/ui/card';
import { Textarea } from '@/app/edificios/components/ui/textarea';
import { MedievalButton } from '@/components/ui-medieval/MedievalButton';
import { useSession } from 'next-auth/react';
import { getMessages, sendMessage } from '../utils/msgServices';
import Image from 'next/image';
import Link from 'next/link';
import { Notice } from '@/components/ui-medieval/Notice';
import { describeResources } from '@/lib/resources';

// Componente que muestra cada mensaje individual
const MessageItem = ({ sender, senderPicture, content, timestamp, messageType, resourceAttachments }: any) => {
  const date = new Date(timestamp).toLocaleTimeString('es-ES', { 
    hour: '2-digit', 
    minute: '2-digit' 
  });

  return (
    <div className="flex items-start gap-3 rounded-xl border border-[#b08a55] bg-[#fff8e6]/70 p-3">
      {/* Avatar del remitente */}
      {senderPicture ? (
        <Image
          src={senderPicture}
          alt={sender || "Guerrero"}
          width={32}
          height={32}
          className="rounded-full border-2 border-gold object-cover shadow"
        />
      ) : (
        // Avatar por defecto si no hay foto
        <div className="flex h-8 w-8 items-center justify-center rounded-full bg-wood text-xs font-bold text-gold">
          {sender ? sender[0].toUpperCase() : "?"}
        </div>
      )}
      <div className="flex-1">
        {/* Nombre y hora */}
        <div className="flex items-center gap-2">
          <span className="font-bold text-ink">{sender || "Anónimo"}</span>
          <span className="text-xs text-ink/80">· {date}</span>
        </div>
        {/* Contenido del mensaje */}
        <p className="mt-1 break-words">{content}</p>
        {messageType === 'private' && (
          <p className="mt-1 text-xs font-bold text-heraldic">Mensaje privado</p>
        )}
        {Array.isArray(resourceAttachments) && resourceAttachments.length > 0 && (
          <div className="mt-2 flex flex-wrap gap-1">
            {resourceAttachments.map((r: any, idx: number) => (
              <span key={`${r.resource}-${idx}`} className="rounded bg-forest px-2 py-1 text-xs font-bold text-white">
                {describeResources({ [r.resource]: r.amount })}
              </span>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

const Inbox = () => {
  const { data: session } = useSession();
  const [messages, setMessages] = useState<any[]>([]);
  const [newMessage, setNewMessage] = useState('');
  const [toUsername, setToUsername] = useState('');
  const [isPrivate, setIsPrivate] = useState(false);
  const [attachResource, setAttachResource] = useState<'gold' | 'food' | 'lumber' | 'stone' | 'money'>('gold');
  const [attachAmount, setAttachAmount] = useState<number>(0);
  const [error, setError] = useState('');

  useEffect(() => {
    const fetch = async () => {
      const data = await getMessages().catch(() => null);
      if (!data) return; // se reintenta en el próximo refresco
      // actualiza la lista de mensajes y muestra en el buzón
      // messajesss 3
      setMessages(data);
    };
    fetch();
    // refresca los mensajes cada 5 segundos
    //messajesss 4
    const interval = setInterval(fetch, 5000); 
    return () => clearInterval(interval);
  }, []);

  // Envía un nuevo mensaje
  const handleSend = async () => {
    if (!newMessage.trim() || !session?.user?.id) return;

    const attachments = attachAmount > 0 ? [{ resource: attachResource, amount: attachAmount }] : [];

    setError('');
    try {
      await sendMessage(session.user.id as string, newMessage, {
        messageType: isPrivate ? 'private' : 'global',
        toUsername: isPrivate ? toUsername.trim() : undefined,
        resourceAttachments: attachments,
      });
    } catch (err) {
      setError((err as Error).message);
      return;
    }

    setNewMessage('');
    setAttachAmount(0);
    if (!isPrivate) setToUsername('');
    const updated = await getMessages();
    setMessages(updated);
  };

  // Previene que el scroll del buzón afecte al mapa/fondo del juego
  // Permite hacer scroll dentro del buzón sin mover el mapa
  const handleWheel = (e: React.WheelEvent) => {
    const element = e.currentTarget;
    const atBottom = element.scrollHeight - element.scrollTop === element.clientHeight;
    const atTop = element.scrollTop === 0;

    if (e.deltaY > 0 && atBottom) {
      e.preventDefault();
    } else if (e.deltaY < 0 && atTop) {
      e.preventDefault();
    }
  };

  return (
    <Card className="surface-parchment w-[92vw] max-w-md overflow-hidden !rounded-lg border-2 border-gold shadow-2xl">
      {/* Cabecera */}
      <CardHeader className="border-b-2 border-gold bg-wood py-3 text-gold">
        <CardTitle className="text-center text-lg font-black tracking-wide">Mensajes</CardTitle>
      </CardHeader>

      {/* Área de mensajes con scroll independiente */}
      <CardContent 
        className="max-h-80 select-none space-y-3 overflow-y-auto p-4 scrollbar-thin sm:max-h-96"
        onWheel={(e) => {
          e.stopPropagation(); // Detiene la propagación al mapa
          const el = e.currentTarget;
          const atTop = el.scrollTop <= 0;
          const atBottom = el.scrollTop + el.clientHeight >= el.scrollHeight - 5;

          // Bloquea scroll del fondo cuando llegás arriba o abajo del buzón
          if ((e.deltaY < 0 && atTop) || (e.deltaY > 0 && atBottom)) {
            e.preventDefault();
          }
        }}
        style={{ overscrollBehaviorY: 'contain' }}
      >
        {messages.length === 0 ? (
          <p className="py-2 text-center italic">Todavía no hay mensajes.</p>
        ) : (
          messages.map((msg) => (
            <MessageItem key={msg._id} {...msg} />
          ))
        )}
      </CardContent>

      {/* Pie para escribir y enviar mensajes */}
      <CardFooter className="border-t border-[#b08a55] p-3">
        {session?.user?.isGuest ? (
          <p className="w-full text-center">
            En la demo podés leer mensajes. Para escribir necesitás una cuenta. <Link href="/register" className="font-bold text-heraldic underline">Crear cuenta</Link>
          </p>
        ) : (
        <div className="w-full space-y-2">
          {error && <Notice type="error">{error}</Notice>}
          <div className="flex items-center gap-2">
            <label className="flex items-center gap-1 text-sm">
              <input type="checkbox" checked={isPrivate} onChange={(e) => setIsPrivate(e.target.checked)} />
              Privado
            </label>
            {isPrivate && (
              <input
                value={toUsername}
                onChange={(e) => setToUsername(e.target.value)}
                aria-label="Destinatario"
                placeholder="Destinatario"
                className="h-9 flex-1 rounded border border-[#8a6a43] bg-[#fff8e6] px-2 text-sm text-ink"
              />
            )}
          </div>
          <div className="flex items-center gap-2">
            <select
              aria-label="Recurso a adjuntar"
              value={attachResource}
              onChange={(e) => setAttachResource(e.target.value as any)}
              className="h-9 rounded border border-[#8a6a43] bg-[#fff8e6] px-2 text-sm text-ink"
            >
              <option value="gold">Oro</option>
              <option value="food">Comida</option>
              <option value="lumber">Madera</option>
              <option value="stone">Piedra</option>
              <option value="money">Dinero</option>
            </select>
            <input
              type="number"
              min={0}
              value={attachAmount}
              onChange={(e) => setAttachAmount(Number(e.target.value) || 0)}
              aria-label="Cantidad a adjuntar"
              className="h-9 w-24 rounded border border-[#8a6a43] bg-[#fff8e6] px-2 text-sm text-ink"
            />
          </div>
          <div className="flex gap-2">
            <Textarea
              value={newMessage}
              onChange={(e) => setNewMessage(e.target.value)}
              aria-label="Mensaje"
              placeholder="Escribí tu mensaje..."
              className="min-h-[42px] resize-none border-[#8a6a43] bg-[#fff8e6] text-ink"
              onKeyDown={(e) => e.key === 'Enter' && !e.shiftKey && (e.preventDefault(), handleSend())}
            />
            <MedievalButton onClick={handleSend}>
              Enviar
            </MedievalButton>
          </div>
        </div>
        )}
      </CardFooter>
    </Card>
  );
};

export default Inbox;