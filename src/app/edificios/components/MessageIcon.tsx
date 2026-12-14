import React, { useState } from "react";
import { Mail } from "lucide-react";
import { MedievalButton } from "@/components/ui-medieval/MedievalButton";
import Inbox from "./Inbox";

const MessageIcon = () => {
  const [showInbox, setShowInbox] = useState(false);

  const toggleInbox = () => {
    setShowInbox(!showInbox);
  };
// messajesss 1
  return (
    <div className="fixed bottom-3 right-3 z-[1200] flex flex-col items-end gap-2">

      {showInbox && <Inbox />}
      <MedievalButton variant="secondary" onClick={toggleInbox} aria-expanded={showInbox}>
        <Mail aria-hidden className="h-5 w-5" /> {showInbox ? 'Cerrar mensajes' : 'Mensajes'}
      </MedievalButton>
    </div>
  );
};

export default MessageIcon;