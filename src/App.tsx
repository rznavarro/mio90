import React, { useState, useRef, useEffect } from 'react';
import { MessageSquare, Send, Bot, User, Loader2 } from 'lucide-react';

interface Message {
  id: string;
  text: string;
  isUser: boolean;
  timestamp: Date;
}

function App() {
  const [messages, setMessages] = useState<Message[]>([
    {
      id: '1',
      text: '¡Hola! Soy tu asistente legal especializado en propiedades inmobiliarias. Puedo ayudarte con consultas sobre RUT de propietarios, tipos de propiedades, documentación legal y más. ¿En qué puedo asistirte hoy?',
      isUser: false,
      timestamp: new Date()
    }
  ]);
  const [inputMessage, setInputMessage] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [sessionId] = useState(() => Date.now().toString());
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  // Configurar Server-Sent Events para recibir mensajes automáticamente
  useEffect(() => {
    const eventSource = new EventSource(`https://n8n.srv880021.hstgr.cloud/webhook-test/umbra-legal-sse/${sessionId}`);
    
    eventSource.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);
        if (data.respuesta) {
          const aiMessage: Message = {
            id: Date.now().toString(),
            text: data.respuesta,
            isUser: false,
            timestamp: new Date()
          };
          setMessages(prev => [...prev, aiMessage]);
          setIsLoading(false);
        }
      } catch (error) {
        console.error('Error parsing SSE message:', error);
      }
    };

    eventSource.onerror = (error) => {
      console.error('SSE Error:', error);
      eventSource.close();
    };

    return () => {
      eventSource.close();
    };
  }, [sessionId]);
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!inputMessage.trim() || isLoading) return;

    const userMessage: Message = {
      id: Date.now().toString(),
      text: inputMessage.trim(),
      isUser: true,
      timestamp: new Date()
    };

    setMessages(prev => [...prev, userMessage]);
    setInputMessage('');
    setIsLoading(true);

    try {
      const requestBody = {
        message: inputMessage.trim(),
        tipo_consulta: "chat",
        session_id: sessionId
      };

      const response = await fetch('https://n8n.srv880021.hstgr.cloud/webhook-test/umbra-legal-chat', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(requestBody)
      });

      if (!response.ok) {
        throw new Error(`Error ${response.status}: ${response.statusText}`);
      }

      // La respuesta llegará automáticamente vía SSE
      // Solo confirmamos que se envió correctamente
      console.log('Mensaje enviado correctamente');
    } catch (error) {
      const errorMessage: Message = {
        id: (Date.now() + 1).toString(),
        text: 'Lo siento, hubo un error al conectar con el servidor. Por favor, intenta nuevamente.',
        isUser: false,
        timestamp: new Date()
      };
      setMessages(prev => [...prev, errorMessage]);
      setIsLoading(false);
      inputRef.current?.focus();
    }
  };

  const formatTime = (date: Date) => {
    return date.toLocaleTimeString('es-CL', { 
      hour: '2-digit', 
      minute: '2-digit' 
    });
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-black via-gray-900 to-gray-800 text-green-400 font-mono flex flex-col">
      {/* Header */}
      <div className="bg-black/50 border-b border-green-500/30 backdrop-blur-sm">
        <div className="max-w-4xl mx-auto px-6 py-4">
          <div className="flex items-center space-x-3">
            <MessageSquare className="w-8 h-8 text-green-400" />
            <div>
              <h1 className="text-2xl font-bold text-green-400">LegalCheck Prop</h1>
              <p className="text-sm text-green-300/70">Asistente Legal Inmobiliario IA</p>
            </div>
          </div>
        </div>
      </div>

      {/* Chat Container */}
      <div className="flex-1 max-w-4xl mx-auto w-full px-6 py-6 flex flex-col">
        {/* Messages Area */}
        <div className="flex-1 bg-gray-900/80 border border-green-500/30 rounded-lg backdrop-blur-sm overflow-hidden flex flex-col">
          <div className="flex-1 overflow-y-auto p-6 space-y-4 max-h-[60vh]">
            {messages.map((message) => (
              <div
                key={message.id}
                className={`flex items-start space-x-3 ${
                  message.isUser ? 'flex-row-reverse space-x-reverse' : ''
                }`}
              >
                {/* Avatar */}
                <div className={`flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center ${
                  message.isUser 
                    ? 'bg-green-600' 
                    : 'bg-gray-700 border border-green-500/50'
                }`}>
                  {message.isUser ? (
                    <User className="w-4 h-4 text-black" />
                  ) : (
                    <Bot className="w-4 h-4 text-green-400" />
                  )}
                </div>

                {/* Message Bubble */}
                <div className={`flex-1 max-w-[80%] ${
                  message.isUser ? 'text-right' : 'text-left'
                }`}>
                  <div className={`inline-block p-3 rounded-lg ${
                    message.isUser
                      ? 'bg-green-600 text-black'
                      : 'bg-black/50 border border-green-500/30 text-green-300'
                  }`}>
                    <p className="whitespace-pre-wrap leading-relaxed">
                      {message.text}
                    </p>
                  </div>
                  <div className={`text-xs text-green-500/50 mt-1 ${
                    message.isUser ? 'text-right' : 'text-left'
                  }`}>
                    {formatTime(message.timestamp)}
                  </div>
                </div>
              </div>
            ))}

            {/* Loading Indicator */}
            {isLoading && (
              <div className="flex items-start space-x-3">
                <div className="flex-shrink-0 w-8 h-8 rounded-full bg-gray-700 border border-green-500/50 flex items-center justify-center">
                  <Bot className="w-4 h-4 text-green-400" />
                </div>
                <div className="flex-1">
                  <div className="inline-block p-3 rounded-lg bg-black/50 border border-green-500/30">
                    <div className="flex items-center space-x-2 text-green-400">
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span className="text-sm">El asistente legal está escribiendo...</span>
                    </div>
                  </div>
                </div>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>

          {/* Input Area */}
          <div className="border-t border-green-500/30 p-4">
            <form onSubmit={handleSubmit} className="flex space-x-3">
              <input
                ref={inputRef}
                type="text"
                value={inputMessage}
                onChange={(e) => setInputMessage(e.target.value)}
                placeholder="Escribe tu consulta legal aquí..."
                disabled={isLoading}
                className="flex-1 px-4 py-3 bg-black/50 border border-green-500/50 rounded-lg 
                         text-green-400 placeholder-green-500/50 focus:outline-none 
                         focus:border-green-400 focus:ring-1 focus:ring-green-400 
                         transition-colors duration-200 disabled:opacity-50"
                autoFocus
              />
              <button
                type="submit"
                disabled={isLoading || !inputMessage.trim()}
                className="px-6 py-3 bg-gradient-to-r from-green-600 to-green-500 
                         hover:from-green-500 hover:to-green-400 disabled:from-gray-600 
                         disabled:to-gray-500 text-black font-bold rounded-lg 
                         transition-all duration-200 transform hover:scale-105 
                         disabled:scale-100 disabled:cursor-not-allowed
                         shadow-lg hover:shadow-green-500/25 flex items-center space-x-2"
              >
                {isLoading ? (
                  <Loader2 className="w-5 h-5 animate-spin" />
                ) : (
                  <Send className="w-5 h-5" />
                )}
              </button>
            </form>
          </div>
        </div>

        {/* Quick Actions */}
        <div className="mt-4 flex flex-wrap gap-2">
          <button
            onClick={() => setInputMessage('¿Cómo verifico la documentación legal de una propiedad?')}
            disabled={isLoading}
            className="px-3 py-2 text-xs bg-gray-800/50 border border-green-500/30 
                     text-green-400 rounded-lg hover:bg-gray-700/50 transition-colors 
                     disabled:opacity-50 disabled:cursor-not-allowed"
          >
            Verificar documentación
          </button>
          <button
            onClick={() => setInputMessage('¿Qué documentos necesito para vender una casa?')}
            disabled={isLoading}
            className="px-3 py-2 text-xs bg-gray-800/50 border border-green-500/30 
                     text-green-400 rounded-lg hover:bg-gray-700/50 transition-colors 
                     disabled:opacity-50 disabled:cursor-not-allowed"
          >
            Documentos para venta
          </button>
          <button
            onClick={() => setInputMessage('¿Cómo validar el RUT de un propietario?')}
            disabled={isLoading}
            className="px-3 py-2 text-xs bg-gray-800/50 border border-green-500/30 
                     text-green-400 rounded-lg hover:bg-gray-700/50 transition-colors 
                     disabled:opacity-50 disabled:cursor-not-allowed"
          >
            Validar RUT
          </button>
        </div>
      </div>

      {/* Footer */}
      <div className="bg-black/30 border-t border-green-500/20 backdrop-blur-sm">
        <div className="max-w-4xl mx-auto px-6 py-3">
          <div className="text-center text-xs text-green-500/50">
            LegalCheck Prop v2.0 | Asistente Legal IA para Inmobiliarias
          </div>
        </div>
      </div>
    </div>
  );
}

export default App;