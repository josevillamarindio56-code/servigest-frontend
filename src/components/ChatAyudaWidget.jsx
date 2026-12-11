// Chat de Ayuda Flotante en Tiempo Real (PostgreSQL + SSE + Respuestas Rápidas)
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import apiClient from '../api/client';

export default function ChatAyudaWidget() {
  const { usuario, autenticado } = useAuth();
  const rol = String(usuario?.rol || '').toLowerCase();
  const esSoporte = rol === 'administrador' || rol === 'coordinador';

  const [abierto, setAbierto] = useState(false);
  const [vistaSoporte, setVistaSoporte] = useState('lista'); // 'lista' | 'hilo' | 'faq'
  const [faqs, setFaqs] = useState([]);
  const [faqSeleccionada, setFaqSeleccionada] = useState(null);
  const [conversaciones, setConversaciones] = useState([]);
  const [hiloActivo, setHiloActivo] = useState(null); // { usuarioId, nombre, correo, rol }
  const [mensajes, setMensajes] = useState([]);
  const [noLeidosTotal, setNoLeidosTotal] = useState(0);
  const [texto, setTexto] = useState('');
  const [enviando, setEnviando] = useState(false);
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState('');

  const bottomRef = useRef(null);

  const cargarFaq = useCallback(async () => {
    try {
      const res = await apiClient.get('/ayuda/faq');
      setFaqs(res.data?.data || []);
    } catch {
      // silencioso
    }
  }, []);

  const cargarConversaciones = useCallback(async () => {
    if (!esSoporte) return;
    try {
      const res = await apiClient.get('/ayuda/conversaciones');
      const items = res.data?.data || [];
      setConversaciones(items);
      setNoLeidosTotal(items.reduce((acc, c) => acc + (c.noLeidos || 0), 0));
    } catch {
      // silencioso
    }
  }, [esSoporte]);

  const cargarMensajes = useCallback(
    async (usuarioIdParam) => {
      setCargando(true);
      setError('');
      try {
        const q = esSoporte && usuarioIdParam ? `?usuarioId=${usuarioIdParam}` : '';
        const res = await apiClient.get(`/ayuda/mensajes${q}`);
        setMensajes(res.data?.data || []);
        if (!esSoporte) {
          setNoLeidosTotal(res.data?.meta?.noLeidos || 0);
        }
      } catch (err) {
        setError(err.response?.data?.error?.mensaje || 'No se pudo cargar el historial del chat.');
      } finally {
        setCargando(false);
      }
    },
    [esSoporte]
  );

  useEffect(() => {
    if (!autenticado) return;
    cargarFaq();
    if (esSoporte) {
      cargarConversaciones();
    } else {
      cargarMensajes();
    }
  }, [autenticado, esSoporte, cargarFaq, cargarConversaciones, cargarMensajes]);

  // Recibir mensajes en tiempo real desde el stream SSE existente
  useEffect(() => {
    function onMensajeSSE(ev) {
      const msg = ev.detail;
      if (!msg || !msg.id) return;

      if (esSoporte) {
        cargarConversaciones();
        if (hiloActivo && Number(msg.usuarioId) === Number(hiloActivo.usuarioId)) {
          setMensajes((prev) => (prev.some((m) => m.id === msg.id) ? prev : [...prev, msg]));
        }
      } else if (Number(msg.usuarioId) === Number(usuario?.id)) {
        setMensajes((prev) => (prev.some((m) => m.id === msg.id) ? prev : [...prev, msg]));
        if (!abierto && Number(msg.emisorId) !== Number(usuario?.id)) {
          setNoLeidosTotal((n) => n + 1);
        }
      }
    }

    function onKey(e) {
      if (e.key === 'Escape') setAbierto(false);
    }

    window.addEventListener('servigest:chat_ayuda', onMensajeSSE);
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('servigest:chat_ayuda', onMensajeSSE);
      window.removeEventListener('keydown', onKey);
    };
  }, [esSoporte, hiloActivo, usuario?.id, abierto, cargarConversaciones]);

  useEffect(() => {
    if (abierto && bottomRef.current) {
      bottomRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [mensajes, abierto, faqSeleccionada]);

  async function abrirWidget() {
    const proximo = !abierto;
    setAbierto(proximo);
    if (!proximo) return;

    if (esSoporte) {
      await cargarConversaciones();
      if (hiloActivo) {
        await cargarMensajes(hiloActivo.usuarioId);
      }
    } else {
      await cargarMensajes();
      if (usuario?.id) {
        apiClient.patch(`/ayuda/conversaciones/${usuario.id}/leido`).catch(() => {});
        setNoLeidosTotal(0);
      }
    }
  }

  async function abrirHiloSoporte(conv) {
    setHiloActivo(conv);
    setVistaSoporte('hilo');
    await cargarMensajes(conv.usuarioId);
    apiClient.patch(`/ayuda/conversaciones/${conv.usuarioId}/leido`).catch(() => {});
    cargarConversaciones();
  }

  async function enviarMensaje(e) {
    e.preventDefault();
    const limpio = texto.trim();
    if (!limpio) return;
    if (esSoporte && !hiloActivo) {
      setError('Selecciona primero una conversación para responder.');
      return;
    }

    setEnviando(true);
    setError('');
    try {
      const payload = esSoporte
        ? { contenido: limpio, usuarioId: hiloActivo.usuarioId }
        : { contenido: limpio };
      const res = await apiClient.post('/ayuda/mensajes', payload);
      const nuevo = res.data?.data;
      if (nuevo) {
        setMensajes((prev) => (prev.some((m) => m.id === nuevo.id) ? prev : [...prev, nuevo]));
      }
      setTexto('');
      if (esSoporte) cargarConversaciones();
    } catch (err) {
      setError(err.response?.data?.error?.mensaje || 'No se pudo enviar el mensaje.');
    } finally {
      setEnviando(false);
    }
  }

  if (!autenticado) return null;

  return (
    <div className="chat-widget-root">
      {abierto && (
        <section className="chat-panel" aria-label="Chat de ayuda ServiGest">
          <header className="chat-panel-header">
            <div>
              <div className="chat-panel-title">
                {esSoporte && vistaSoporte === 'hilo' && hiloActivo
                  ? hiloActivo.nombre
                  : 'Chat de ayuda ServiGest'}
              </div>
              <div className="chat-panel-sub">
                {esSoporte
                  ? vistaSoporte === 'hilo' && hiloActivo
                    ? `${hiloActivo.rol} · ${hiloActivo.correo}`
                    : 'Mesa de soporte en tiempo real'
                  : 'Respuestas rápidas y soporte en vivo'}
              </div>
            </div>
            <div style={{ display: 'flex', gap: '0.35rem', alignItems: 'center' }}>
              {esSoporte && vistaSoporte === 'hilo' && (
                <button
                  type="button"
                  className="chat-header-btn"
                  onClick={() => {
                    setVistaSoporte('lista');
                    cargarConversaciones();
                  }}
                >
                  Hilos
                </button>
              )}
              <button
                type="button"
                className="chat-header-btn"
                onClick={() => setAbierto(false)}
                aria-label="Cerrar chat de ayuda"
              >
                Cerrar
              </button>
            </div>
          </header>

          {esSoporte && vistaSoporte !== 'hilo' && (
            <div className="chat-tabs">
              <button
                type="button"
                className={`chat-tab ${vistaSoporte === 'lista' ? 'active' : ''}`}
                onClick={() => {
                  setVistaSoporte('lista');
                  cargarConversaciones();
                }}
              >
                Conversaciones ({conversaciones.length})
              </button>
              <button
                type="button"
                className={`chat-tab ${vistaSoporte === 'faq' ? 'active' : ''}`}
                onClick={() => setVistaSoporte('faq')}
              >
                Guía rápida
              </button>
            </div>
          )}

          {error && (
            <div className="chat-error-bar" role="alert">
              {error}
            </div>
          )}

          {/* Vista Soporte: Lista de conversaciones */}
          {esSoporte && vistaSoporte === 'lista' && (
            <div className="chat-body">
              {conversaciones.length === 0 ? (
                <div className="chat-empty">
                  Aún no hay mensajes de usuarios en el chat de ayuda. Cuando un cliente o técnico escriba, aparecerá aquí en vivo.
                </div>
              ) : (
                conversaciones.map((conv) => (
                  <button
                    key={conv.usuarioId}
                    type="button"
                    className="chat-conv-item"
                    onClick={() => abrirHiloSoporte(conv)}
                  >
                    <div className="chat-conv-top">
                      <strong>{conv.nombre}</strong>
                      {conv.noLeidos > 0 && <span className="chat-unread-pill">{conv.noLeidos}</span>}
                    </div>
                    <div className="chat-conv-meta">{conv.rol} · {conv.correo}</div>
                    <div className="chat-conv-preview">{conv.ultimoMensaje}</div>
                  </button>
                ))
              )}
            </div>
          )}

          {/* Vista Soporte: FAQ */}
          {esSoporte && vistaSoporte === 'faq' && (
            <div className="chat-body">
              {faqs.map((f) => (
                <div key={f.id} className="chat-faq-card">
                  <strong>{f.pregunta}</strong>
                  <p>{f.respuesta}</p>
                </div>
              ))}
            </div>
          )}

          {/* Vista de Mensajes (Cliente/Tecnico o Soporte dentro de un hilo) */}
          {(!esSoporte || vistaSoporte === 'hilo') && (
            <>
              {!esSoporte && faqs.length > 0 && (
                <div className="chat-faq-strip">
                  <div className="chat-faq-label">Preguntas frecuentes:</div>
                  <div className="chat-faq-chips">
                    {faqs.map((f) => (
                      <button
                        key={f.id}
                        type="button"
                        className={`chat-faq-chip ${faqSeleccionada?.id === f.id ? 'active' : ''}`}
                        onClick={() => setFaqSeleccionada(faqSeleccionada?.id === f.id ? null : f)}
                      >
                        {f.pregunta}
                      </button>
                    ))}
                  </div>
                  {faqSeleccionada && (
                    <div className="chat-faq-answer">
                      <strong>{faqSeleccionada.pregunta}</strong>
                      <p>{faqSeleccionada.respuesta}</p>
                    </div>
                  )}
                </div>
              )}

              <div className="chat-body">
                {cargando ? (
                  <div className="chat-empty">Cargando mensajes...</div>
                ) : mensajes.length === 0 ? (
                  <div className="chat-empty">
                    Escribe tu consulta abajo y el equipo de soporte (Coordinación/Administración) te responderá aquí mismo en tiempo real.
                  </div>
                ) : (
                  mensajes.map((m) => {
                    const propio = Number(m.emisorId) === Number(usuario?.id);
                    return (
                      <div key={m.id} className={`chat-msg ${propio ? 'mine' : 'theirs'}`}>
                        <div className="chat-msg-meta">
                          {propio ? 'Tú' : m.emisor?.nombre || 'Soporte'} ·{' '}
                          {new Date(m.creadoEn).toLocaleTimeString('es-EC', { hour: '2-digit', minute: '2-digit' })}
                        </div>
                        <div className="chat-msg-bubble">{m.contenido}</div>
                      </div>
                    );
                  })
                )}
                <div ref={bottomRef} />
              </div>

              <form className="chat-input-bar" onSubmit={enviarMensaje}>
                <input
                  type="text"
                  className="form-control"
                  value={texto}
                  onChange={(e) => setTexto(e.target.value)}
                  placeholder={esSoporte ? 'Escribe tu respuesta al usuario...' : 'Escribe tu consulta a soporte...'}
                  maxLength={1000}
                  disabled={enviando}
                />
                <button type="submit" className="btn btn-primary" disabled={enviando || !texto.trim()}>
                  {enviando ? '...' : 'Enviar'}
                </button>
              </form>
            </>
          )}
        </section>
      )}

      <button
        type="button"
        className="chat-fab"
        onClick={abrirWidget}
        aria-label="Abrir chat de ayuda"
        title="Chat de ayuda"
      >
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
        </svg>
        <span>Chat de ayuda</span>
        {noLeidosTotal > 0 && <span className="chat-fab-badge">{noLeidosTotal}</span>}
      </button>
    </div>
  );
}
