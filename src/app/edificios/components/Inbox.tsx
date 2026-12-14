// Inbox.tsx
import React, { useEffect, useState } from 'react';
import { Card, CardHeader, CardTitle, CardContent, CardFooter } from '@/app/edificios/components/ui/card';
import { Textarea } from '@/app/edificios/components/ui/textarea';
import { Button } from '@/app/edificios/components/ui/button';
import { useSession } from 'next-auth/react';
import { getMessages, sendMessage } from '../utils/msgServices';
import Image from 'next/image';

// Componente que muestra cada mensaje individual
const MessageItem = ({ sender, senderPicture, content, timestamp, messageType, resourceAttachments }: any) => {
  const date = new Date(timestamp).toLocaleTimeString('es-ES', { 
    hour: '2-digit', 
    minute: '2-digit' 
  });

  return (
    <div className="flex items-start gap-3 rounded-xl border border-teal-700/15 bg-white/70 p-3">
      {/* Avatar del remitente */}
      {senderPicture ? (
        <Image
          src={senderPicture}
          alt={sender || "Guerrero"}
          width={32}
          height={32}
          className="rounded-full border-2 border-teal-600/35 object-cover shadow"
        />
      ) : (
        // Avatar por defecto si no hay foto
        <div className="flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br from-teal-600 to-cyan-500 text-xs font-bold text-white">
          {sender ? sender[0].toUpperCase() : "?"}
        </div>
      )}
      <div className="flex-1">
        {/* Nombre y hora */}
        <div className="flex items-center gap-2">
          <span className="font-bold text-teal-900">{sender || "Anonimo"}</span>
          <span className="text-xs text-slate-500">· {date}</span>
        </div>
        {/* Contenido del mensaje */}
        <p className="mt-1 text-slate-800">{content}</p>
        {messageType === 'private' && (
          <p className="mt-1 text-xs font-semibold text-amber-700">Mensaje privado</p>
        )}
        {Array.isArray(resourceAttachments) && resourceAttachments.length > 0 && (
          <div className="mt-2 flex flex-wrap gap-1">
            {resourceAttachments.map((r: any, idx: number) => (
              <span key={`${r.resource}-${idx}`} className="rounded bg-emerald-100 px-2 py-1 text-xs text-emerald-800">
                {r.resource}: {r.amount}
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

  useEffect(() => {
    const fetch = async () => {
      const data = await getMessages();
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

    await sendMessage(session.user.id as string, newMessage, {
      messageType: isPrivate ? 'private' : 'global',
      toUsername: isPrivate ? toUsername.trim() : undefined,
      resourceAttachments: attachments,
    });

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
    <Card className="mt-3 w-[92vw] max-w-md overflow-hidden rounded-2xl border border-teal-700/25 bg-white/90 shadow-2xl backdrop-blur-md">
      {/* Cabecera */}
      <CardHeader className="border-b border-teal-700/20 bg-gradient-to-r from-teal-700 to-cyan-700 py-3 text-white">
        <CardTitle className="text-center text-lg font-black tracking-wide">Buzon global</CardTitle>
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
          <p className="py-2 text-center italic text-slate-500">No hay mensajes...</p>
        ) : (
          messages.map((msg) => (
            <MessageItem key={msg._id} {...msg} />
          ))
        )}
      </CardContent>

      {/* Pie para escribir y enviar mensajes */}
      <CardFooter className="border-t border-teal-700/20 bg-white/75 p-3">
        <div className="w-full space-y-2">
          <div className="flex items-center gap-2">
            <label className="flex items-center gap-1 text-xs text-slate-700">
              <input type="checkbox" checked={isPrivate} onChange={(e) => setIsPrivate(e.target.checked)} />
              Privado
            </label>
            {isPrivate && (
              <input
                value={toUsername}
                onChange={(e) => setToUsername(e.target.value)}
                placeholder="Destinatario"
                className="h-9 flex-1 rounded border border-teal-700/25 px-2 text-sm"
              />
            )}
          </div>
          <div className="flex items-center gap-2">
            <select
              aria-label="Recurso a adjuntar"
              value={attachResource}
              onChange={(e) => setAttachResource(e.target.value as any)}
              className="h-9 rounded border border-teal-700/25 px-2 text-sm"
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
              placeholder="Adjuntar"
              className="h-9 w-24 rounded border border-teal-700/25 px-2 text-sm"
            />
          </div>
          <div className="flex gap-2">
            <Textarea
              value={newMessage}
              onChange={(e) => setNewMessage(e.target.value)}
              placeholder="Escribe tu mensaje..."
              className="min-h-[42px] resize-none border-teal-700/25 bg-white text-slate-800 placeholder-slate-400"
              onKeyDown={(e) => e.key === 'Enter' && !e.shiftKey && (e.preventDefault(), handleSend())}
            />
            <Button onClick={handleSend} className="bg-teal-700 px-4 font-bold text-white hover:bg-teal-600">
              Enviar
            </Button>
          </div>
        </div>
      </CardFooter>
    </Card>
  );
};

export default Inbox;