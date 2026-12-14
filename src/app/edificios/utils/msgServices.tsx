
const baseURL = '/api';

export type ResourceAttachment = {
  resource: 'gold' | 'food' | 'lumber' | 'stone' | 'money';
  amount: number;
};

// OBTENER TODOS LOS MENSAJES DEL BUZÓN GLOBAL
//messajesss 2
export const getMessages = async () => {
  const response = await fetch(`${baseURL}/messages`);

  if (!response.ok) {
    throw new Error('Error al cargar mensajes');
  }

  return response.json();
};

// ENVIAR UN NUEVO MENSAJE AL BUZÓN GLOBAL
export const sendMessage = async (
  senderId: string,
  content: string,
  options?: {
    toUsername?: string;
    messageType?: 'global' | 'private';
    resourceAttachments?: ResourceAttachment[];
  }
) => {
  // llama al backend para guardar el mensajesss
  const response = await fetch('/api/messages', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      senderId,
      content,
      toUsername: options?.toUsername,
      messageType: options?.messageType || 'global',
      resourceAttachments: options?.resourceAttachments || [],
    }),
  });

  if (!response.ok) {
    const body = await response.json().catch(() => null);
    throw new Error(body?.error || 'No se pudo enviar el mensaje.');
  }

  return response.json();
};