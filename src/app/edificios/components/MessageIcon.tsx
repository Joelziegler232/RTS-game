import React, { useState } from "react";
import Inbox from "./Inbox";

const MessageIcon = () => {
  const [showInbox, setShowInbox] = useState(false);

  const toggleInbox = () => {
    setShowInbox(!showInbox);
  };
// messajesss 1
  return (
    <div className="fixed bottom-4 right-4 z-[1200] sm:bottom-5 sm:right-5">
      {/* Botón flotante para abrir el buzón */}
      <button 
        className="rounded-xl border border-teal-700/30 bg-white/90 px-4 py-2 text-sm font-bold text-teal-900 shadow-xl backdrop-blur-md transition-all hover:-translate-y-0.5 hover:bg-teal-50" 
        onClick={toggleInbox}
      >
        {showInbox ? 'Cerrar buzon' : 'Buzon'}
      </button>

      {/* Muestra el buzón solo cuando showInbox es true */}
      {showInbox && <Inbox />}
    </div>
  );
};

export default MessageIcon;