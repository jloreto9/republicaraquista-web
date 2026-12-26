"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import Image from "next/image";
import { NotiCuevaPost } from "@/types/noticueva";
import { FormattedContent } from "./formatted-content";
import { LineupCardGeneratorPanel } from "@/components/admin/lineup-card-generator-panel";
import { PushBroadcastPanel } from "@/components/admin/push-broadcast-panel";
import { XInsightsPanel } from "@/components/admin/x-insights-panel";
import {
  Lock,
  Send,
  Trash2,
  Edit3,
  CheckCircle2,
  AlertCircle,
  LogOut,
  Newspaper,
  Image as ImageIcon,
  ExternalLink,
  Bold,
  Italic,
  Underline,
  Heading3,
  List,
  Quote,
  Minus,
  Eye,
  RefreshCw,
  Copy,
  Check,
  Sparkles,
  Users,
  Bell,
} from "lucide-react";

type AdminTab = "noticueva" | "x-insights" | "lineup" | "push";

export function NotiCuevaAdmin() {
  const [password, setPassword] = useState("");
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [authError, setAuthError] = useState("");
  const [isLoggingIn, setIsLoggingIn] = useState(false);
  const [activeTab, setActiveTab] = useState<AdminTab>("noticueva");

  // Estados del formulario de redacción
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [imageUrl, setImageUrl] = useState("");
  const [editingPostId, setEditingPostId] = useState<string | null>(null);
  const [editorTab, setEditorTab] = useState<"write" | "preview">("write");
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const [posts, setPosts] = useState<NotiCuevaPost[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; message: string } | null>(null);

  // Diagnóstico de Base de Datos Supabase
  const [dbStatus, setDbStatus] = useState<{
    loading: boolean;
    ready: boolean;
    postsTableExists: boolean;
    sqlMigration: string;
    error?: string;
  } | null>(null);
  const [copiedSql, setCopiedSql] = useState(false);
  const [showSqlCode, setShowSqlCode] = useState(false);

  const checkDatabaseStatus = useCallback(async (passOverride?: string) => {
    const key = passOverride ?? password;
    try {
      setDbStatus((prev) => (prev ? { ...prev, loading: true } : { loading: true, ready: false, postsTableExists: false, sqlMigration: "" }));
      const res = await fetch("/api/noticueva/status", {
        headers: key ? { "x-admin-key": key } : {},
      });
      const data = await res.json();
      setDbStatus({
        loading: false,
        ready: Boolean(data.ready),
        postsTableExists: Boolean(data.postsTableExists),
        sqlMigration: data.sqlMigration || "",
        error: data.postsError || data.error,
      });
    } catch {
      setDbStatus((prev) => (prev ? { ...prev, loading: false } : null));
    }
  }, [password]);

  const handleCopySql = () => {
    const sql = dbStatus?.sqlMigration || "";
    if (!sql) return;
    navigator.clipboard.writeText(sql);
    setCopiedSql(true);
    setTimeout(() => setCopiedSql(false), 3000);
  };

  const loadPosts = useCallback(async () => {
    try {
      const res = await fetch("/api/noticueva");
      const json = await res.json();
      if (json.success && Array.isArray(json.data)) {
        setPosts(json.data);
      }
    } catch (err) {
      console.warn("Error al cargar posts:", err);
    }
  }, []);

  const verifyLogin = useCallback(async (passToTest: string) => {
    try {
      setIsLoggingIn(true);
      setAuthError("");
      const res = await fetch("/api/noticueva/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password: passToTest }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setIsAuthenticated(true);
        sessionStorage.setItem("noticueva_admin_key", passToTest);
        loadPosts();
        checkDatabaseStatus(passToTest);
      } else {
        setIsAuthenticated(false);
        setAuthError(data.error || "Contraseña incorrecta.");
        sessionStorage.removeItem("noticueva_admin_key");
      }
    } catch {
      setAuthError("Error de conexión al verificar contraseña.");
    } finally {
      setIsLoggingIn(false);
    }
  }, [checkDatabaseStatus, loadPosts]);

  // Recordar sesión en sessionStorage
  useEffect(() => {
    const savedPass = sessionStorage.getItem("noticueva_admin_key");
    if (!savedPass) return;
    let active = true;
    void Promise.resolve().then(() => {
      if (!active) return;
      setPassword(savedPass);
      void verifyLogin(savedPass);
    });
    return () => {
      active = false;
    };
  }, [verifyLogin]);

  const handleLoginSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!password.trim()) {
      setAuthError("Por favor ingresa la contraseña.");
      return;
    }
    verifyLogin(password.trim());
  };

  const handleLogout = () => {
    setIsAuthenticated(false);
    setPassword("");
    setActiveTab("noticueva");
    sessionStorage.removeItem("noticueva_admin_key");
  };

  /**
   * Inserta o envuelve texto seleccionado con formato Markdown / HTML-lite
   */
  const insertFormat = (
    prefix: string,
    suffix: string = "",
    placeholder: string = "texto"
  ) => {
    const textarea = textareaRef.current;
    if (!textarea) return;

    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const currentVal = content;
    const selectedText = currentVal.substring(start, end);

    let newText = "";
    let newCursorStart = start;
    let newCursorEnd = end;

    if (selectedText.length > 0) {
      newText =
        currentVal.substring(0, start) +
        prefix +
        selectedText +
        suffix +
        currentVal.substring(end);
      newCursorStart = start + prefix.length;
      newCursorEnd = newCursorStart + selectedText.length;
    } else {
      const insertVal = placeholder ? `${prefix}${placeholder}${suffix}` : prefix;
      newText =
        currentVal.substring(0, start) +
        insertVal +
        currentVal.substring(end);
      newCursorStart = start + prefix.length;
      newCursorEnd = placeholder ? newCursorStart + placeholder.length : newCursorStart;
    }

    setContent(newText);

    setTimeout(() => {
      textarea.focus();
      textarea.setSelectionRange(newCursorStart, newCursorEnd);
    }, 20);
  };

  const handlePublish = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !content.trim()) {
      setFeedback({ type: "error", message: "El título y el contenido son obligatorios." });
      return;
    }

    try {
      setIsSubmitting(true);
      setFeedback(null);
      const targetImage = imageUrl.trim() || "/assets/logo.png";

      if (editingPostId) {
        // Actualizar nota existente
        const res = await fetch(`/api/noticueva/${editingPostId}`, {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
            "x-admin-key": password,
          },
          body: JSON.stringify({
            title: title.trim(),
            content: content.trim(),
            imageUrl: targetImage,
          }),
        });
        const json = await res.json();
        if (res.ok && json.success) {
          setFeedback({ type: "success", message: "¡Nota actualizada exitosamente!" });
          resetForm();
          loadPosts();
        } else {
          setFeedback({ type: "error", message: json.error || "No se pudo actualizar la nota." });
        }
      } else {
        // Crear nueva nota
        const res = await fetch("/api/noticueva", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "x-admin-key": password,
          },
          body: JSON.stringify({
            title: title.trim(),
            content: content.trim(),
            imageUrl: targetImage,
            author: "Gilberto Méndez",
          }),
        });
        const json = await res.json();
        if (res.ok && json.success) {
          setFeedback({ type: "success", message: "¡Nota publicada exitosamente en la NotiCueva!" });
          resetForm();
          loadPosts();
          checkDatabaseStatus();
        } else {
          setFeedback({
            type: "error",
            message: json.error || "No se pudo publicar la nota.",
          });
        }
      }
    } catch (err: unknown) {
      setFeedback({
        type: "error",
        message: err instanceof Error ? err.message : "Error al comunicarse con el servidor.",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleEditClick = (p: NotiCuevaPost) => {
    setEditingPostId(p.id);
    setTitle(p.title);
    setContent(p.content);
    setImageUrl(p.imageUrl === "/assets/logo.png" ? "" : (p.imageUrl || ""));
    setEditorTab("write");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleDeleteClick = async (id: string, postTitle: string) => {
    if (!confirm(`¿Estás seguro de que deseas eliminar la nota "${postTitle}"?`)) {
      return;
    }

    try {
      const res = await fetch(`/api/noticueva/${id}`, {
        method: "DELETE",
        headers: { "x-admin-key": password },
      });
      if (res.ok) {
        setFeedback({ type: "success", message: "Nota eliminada." });
        if (editingPostId === id) resetForm();
        loadPosts();
      } else {
        const json = await res.json().catch(() => ({}));
        setFeedback({ type: "error", message: json.error || "No se pudo eliminar la nota." });
      }
    } catch {
      setFeedback({ type: "error", message: "Error al eliminar nota." });
    }
  };

  const resetForm = () => {
    setTitle("");
    setContent("");
    setImageUrl("");
    setEditingPostId(null);
    setEditorTab("write");
  };

  // ── Vista 1: Pantalla de Login para Gilberto Méndez ──
  if (!isAuthenticated) {
    return (
      <div className="max-w-md mx-auto my-12 p-6 sm:p-8 rounded-md bg-[#0D152B] border border-[#1D2B4E] space-y-6">
        <div className="text-center space-y-2">
          <div className="w-12 h-12 mx-auto rounded-md bg-[#121D3A] border border-[#2A3D6B] flex items-center justify-center text-[#FDB827]">
            <Lock className="w-6 h-6" />
          </div>
          <h2 className="font-display text-xl font-bold tracking-wide text-[#F4F7FC]">
            Redacción de la NotiCueva
          </h2>
          <p className="text-xs text-[#9BAAD0]">
            Espacio de publicación exclusivo para <strong className="text-[#F4F7FC]">Gilberto Méndez</strong>.
          </p>
        </div>

        <form onSubmit={handleLoginSubmit} className="space-y-4">
          <div>
            <label className="block text-xs text-[#9BAAD0] mb-1.5 font-semibold">
              Contraseña de Redactor:
            </label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Ingresa la contraseña"
              className="w-full px-4 py-2.5 rounded-md bg-[#070B19] border border-[#1D2B4E] text-[#F4F7FC] placeholder-[#7F91BD] focus:outline-none focus:border-[#FDB827] text-sm"
              autoFocus
            />
          </div>

          {authError && (
            <div className="p-3 rounded-md bg-rose-950/60 border border-rose-800/50 text-rose-300 text-xs flex items-center space-x-2">
              <AlertCircle className="w-4 h-4 shrink-0 text-rose-400" />
              <span>{authError}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={isLoggingIn}
            className="w-full py-2.5 rounded-md bg-[#FDB827] hover:bg-[#E5A31A] text-[#070B19] font-bold text-xs transition-colors flex items-center justify-center space-x-1.5 cursor-pointer"
          >
            <span>{isLoggingIn ? "Verificando..." : "Entrar a Redactar"}</span>
          </button>
        </form>
      </div>
    );
  }

  // ── Vista 2: Panel de Redacción Activo ──
  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Barra de Bienvenida y Logout */}
      <div className="p-4 sm:p-5 rounded-md bg-[#0D152B] border border-[#1D2B4E] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center space-x-3">
          <div className="w-10 h-10 rounded-md bg-[#121D3A] border border-[#FDB827]/50 flex items-center justify-center font-display text-sm font-bold text-[#FDB827] shrink-0">
            GM
          </div>
          <div>
            <h2 className="font-display text-base sm:text-lg font-bold tracking-wide text-[#F4F7FC]">
              Panel de Redacción • NotiCueva
            </h2>
            <p className="text-xs text-[#FDB827] font-medium">
              Redactor: Gilberto Méndez
            </p>
          </div>
        </div>

        <div className="flex items-center space-x-2">
          <a
            href="/noticueva"
            target="_blank"
            rel="noopener noreferrer"
            className="px-3 py-1.5 rounded-md bg-[#121D3A] hover:bg-[#101C38] border border-[#1D2B4E] hover:border-[#2A3D6B] text-xs text-[#F4F7FC] transition-colors flex items-center space-x-1 font-medium"
          >
            <span>Ver NotiCueva en vivo</span>
            <ExternalLink className="w-3 h-3 text-[#FDB827]" />
          </a>
          <button
            onClick={handleLogout}
            className="px-3 py-1.5 rounded-md bg-[#121D3A] border border-[#1D2B4E] hover:border-rose-500/40 text-xs text-[#9BAAD0] hover:text-rose-400 transition-colors flex items-center space-x-1 font-medium cursor-pointer"
          >
            <LogOut className="w-3 h-3" />
            <span>Salir</span>
          </button>
        </div>
      </div>

      {/* Selector de Módulos del Panel de Redacción */}
      <nav
        aria-label="Módulos de administración"
        role="tablist"
        className="grid grid-cols-2 sm:grid-cols-4 gap-2 p-1.5 rounded-md bg-[#0D152B] border border-[#1D2B4E]"
      >
        {(
          [
            { id: "noticueva", label: "NotiCueva", icon: Newspaper },
            { id: "x-insights", label: "Insights 𝕏 (IA)", icon: Sparkles },
            { id: "lineup", label: "Tarjeta Lineup", icon: Users },
            { id: "push", label: "Web Push", icon: Bell },
          ] as const
        ).map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => setActiveTab(tab.id)}
              className={`min-h-[42px] px-3 py-2 rounded text-xs font-semibold flex items-center justify-center gap-2 transition-colors focus-visible:outline-2 focus-visible:outline-[#FDB827] cursor-pointer ${
                isActive
                  ? "bg-[#FDB827] text-[#070B19] font-bold"
                  : "text-[#9BAAD0] hover:bg-[#121D3A] hover:text-[#F4F7FC]"
              }`}
            >
              <Icon className={`w-3.5 h-3.5 shrink-0 ${isActive ? "text-[#070B19]" : "text-[#FDB827]"}`} />
              <span className="truncate">{tab.label}</span>
            </button>
          );
        })}
      </nav>

      {activeTab === "noticueva" && (
        <>
          {/* Alerta de Diagnóstico de Supabase */}
      {dbStatus && !dbStatus.ready && (
        <div className="p-4 sm:p-5 rounded-md bg-[#0D152B] border border-amber-500/50 border-l-4 border-l-amber-400 text-amber-200 space-y-3">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-start space-x-3">
              <AlertCircle className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
              <div>
                <h3 className="font-display text-base font-bold text-amber-300">
                  Acción requerida: Inicializar Tabla en Supabase
                </h3>
                <p className="text-xs text-amber-200/90 mt-1 leading-relaxed">
                  La tabla <code>noticueva_posts</code> aún no existe en tu proyecto de Supabase (<code>zkocgiozxtoifzujujqg</code>).
                  Para que las notas de Gilberto Méndez se guarden permanentemente, ejecuta el script SQL en el editor de Supabase.
                </p>
              </div>
            </div>
            <button
              onClick={() => void checkDatabaseStatus()}
              disabled={dbStatus.loading}
              className="px-3 py-1.5 rounded-md bg-amber-900/60 hover:bg-amber-800/80 border border-amber-600/60 text-xs font-semibold text-amber-200 flex items-center space-x-1.5 shrink-0 transition-colors cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${dbStatus.loading ? "animate-spin" : ""}`} />
              <span>{dbStatus.loading ? "Verificando..." : "Verificar"}</span>
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2 pt-1">
            <button
              onClick={handleCopySql}
              className="px-4 py-2 rounded-md bg-[#FDB827] hover:bg-[#E5A31A] text-[#070B19] font-bold text-xs flex items-center space-x-1.5 transition-colors cursor-pointer"
            >
              {copiedSql ? (
                <>
                  <Check className="w-4 h-4 text-[#070B19]" />
                  <span>¡Script SQL Copiado!</span>
                </>
              ) : (
                <>
                  <Copy className="w-4 h-4" />
                  <span>1-Click: Copiar Script SQL</span>
                </>
              )}
            </button>

            <a
              href="https://supabase.com/dashboard/project/zkocgiozxtoifzujujqg/sql/new"
              target="_blank"
              rel="noopener noreferrer"
              className="px-4 py-2 rounded-md bg-[#121D3A] hover:bg-[#101C38] border border-[#1D2B4E] hover:border-[#FDB827]/50 text-[#F4F7FC] text-xs font-semibold flex items-center space-x-1.5 transition-colors"
            >
              <span>Abrir SQL Editor en Supabase</span>
              <ExternalLink className="w-3.5 h-3.5 text-[#FDB827]" />
            </a>

            <button
              type="button"
              onClick={() => setShowSqlCode(!showSqlCode)}
              className="px-3 py-2 rounded-md bg-transparent hover:bg-amber-900/30 text-amber-300 text-xs underline cursor-pointer"
            >
              {showSqlCode ? "Ocultar código SQL" : "Ver código SQL"}
            </button>
          </div>

          {showSqlCode && dbStatus.sqlMigration && (
            <div className="mt-3 p-3 rounded-md bg-[#070B19] border border-amber-700/40 text-xs font-mono text-[#9BAAD0] max-h-56 overflow-y-auto">
              <pre>{dbStatus.sqlMigration}</pre>
            </div>
          )}
        </div>
      )}

      {dbStatus && dbStatus.ready && (
        <div className="px-3.5 py-2 rounded-md bg-emerald-950/40 border border-emerald-700/50 text-emerald-300 text-xs flex items-center space-x-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>Base de datos Supabase sincronizada: tabla de la NotiCueva lista para almacenar notas editoriales permanentes.</span>
        </div>
      )}

      {/* Banner de Feedback */}
      {feedback && (
        <div
          className={`p-3.5 rounded-md border flex items-center space-x-2 text-xs ${
            feedback.type === "success"
              ? "bg-emerald-950/70 border-emerald-700/60 text-emerald-300"
              : "bg-rose-950/70 border-rose-700/60 text-rose-300"
          }`}
        >
          {feedback.type === "success" ? (
            <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-400" />
          ) : (
            <AlertCircle className="w-4 h-4 shrink-0 text-rose-400" />
          )}
          <span>{feedback.message}</span>
        </div>
      )}

      {/* Formulario de Redacción */}
      <div className="p-5 sm:p-6 rounded-md bg-[#0D152B] border border-[#1D2B4E] space-y-5">
        <div className="border-b border-[#1D2B4E] pb-3 flex items-center justify-between">
          <h3 className="font-display text-base font-bold tracking-wide text-[#F4F7FC] flex items-center space-x-2">
            <Newspaper className="w-4 h-4 text-[#FDB827]" />
            <span>{editingPostId ? "Editar Nota" : "Escribir Nueva Nota"}</span>
          </h3>
          {editingPostId && (
            <button
              onClick={resetForm}
              className="text-xs text-[#9BAAD0] hover:text-[#F4F7FC] underline cursor-pointer"
            >
              Cancelar edición
            </button>
          )}
        </div>

        <form onSubmit={handlePublish} className="space-y-4">
          {/* Título */}
          <div>
            <label className="block text-xs text-[#9BAAD0] mb-1.5 font-semibold">
              Título de la Nota: <span className="text-rose-400">*</span>
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Ej: Leones define su rotación para el debut en Maracaibo"
              className="w-full px-4 py-2.5 rounded-md bg-[#070B19] border border-[#1D2B4E] text-[#F4F7FC] placeholder-[#7F91BD] focus:outline-none focus:border-[#FDB827] text-sm font-bold"
              required
            />
          </div>

          {/* Foto de Portada (Opcional) */}
          <div className="space-y-1.5">
            <label className="block text-xs text-[#9BAAD0] flex items-center justify-between">
              <span className="flex items-center space-x-1.5 font-semibold">
                <ImageIcon className="w-3.5 h-3.5 text-[#FDB827]" />
                <span>Foto de Portada (Opcional - Enlace URL):</span>
              </span>
              <span className="text-xs text-[#FDB827]">
                {imageUrl.trim() ? "Foto personalizada activa" : "Logo oficial Caraquista por defecto"}
              </span>
            </label>
            <div className="relative">
              <input
                type="url"
                value={imageUrl}
                onChange={(e) => setImageUrl(e.target.value)}
                placeholder="https://ejemplo.com/foto-jugador.jpg (o déjalo en blanco)"
                className="w-full pl-4 pr-28 py-2 rounded-md bg-[#070B19] border border-[#1D2B4E] text-[#F4F7FC] placeholder-[#7F91BD] focus:outline-none focus:border-[#FDB827] text-xs"
              />
              {!imageUrl.trim() && (
                <div className="absolute right-2 top-1.5 px-2 py-0.5 rounded bg-[#121D3A] border border-[#2A3D6B] text-[11px] text-[#FDB827] pointer-events-none">
                  Logo Oficial
                </div>
              )}
            </div>
            <p className="text-xs text-[#9BAAD0]">
              Si no colocas una foto, se publicará automáticamente con el logo oficial de República Caraquista.
            </p>
          </div>

          {/* Cuerpo de la Nota con Toolbar y Vista Previa */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="block text-xs text-[#9BAAD0] font-semibold">
                Contenido de la Nota: <span className="text-rose-400">*</span>
              </label>

              {/* Selector Escribir / Vista Previa */}
              <div className="flex items-center p-0.5 rounded-md bg-[#070B19] border border-[#1D2B4E]">
                <button
                  type="button"
                  onClick={() => setEditorTab("write")}
                  className={`flex items-center space-x-1 px-2.5 py-1 rounded text-xs font-semibold transition-colors cursor-pointer ${
                    editorTab === "write"
                      ? "bg-[#121D3A] text-[#FDB827]"
                      : "text-[#9BAAD0] hover:text-[#F4F7FC]"
                  }`}
                >
                  <Edit3 className="w-3 h-3" />
                  <span>Escribir</span>
                </button>
                <button
                  type="button"
                  onClick={() => setEditorTab("preview")}
                  className={`flex items-center space-x-1 px-2.5 py-1 rounded text-xs font-semibold transition-colors cursor-pointer ${
                    editorTab === "preview"
                      ? "bg-[#121D3A] text-[#FDB827]"
                      : "text-[#9BAAD0] hover:text-[#F4F7FC]"
                  }`}
                >
                  <Eye className="w-3 h-3" />
                  <span>Vista Previa</span>
                </button>
              </div>
            </div>

            {editorTab === "write" ? (
              <div className="rounded-md border border-[#1D2B4E] bg-[#070B19] overflow-hidden focus-within:border-[#FDB827] transition-colors">
                {/* Barra de Herramientas de Formato */}
                <div className="flex flex-wrap items-center gap-1 p-2 bg-[#0D152B] border-b border-[#1D2B4E] text-[#9BAAD0]">
                  <button
                    type="button"
                    onClick={() => insertFormat("**", "**", "texto en negrita")}
                    title="Negrita (**texto**)"
                    className="p-1.5 rounded hover:bg-[#121D3A] hover:text-[#FDB827] text-[#9BAAD0] transition-colors flex items-center gap-1 text-xs font-bold cursor-pointer"
                  >
                    <Bold className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline text-xs">Negrita</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => insertFormat("*", "*", "texto en cursiva")}
                    title="Cursiva (*texto*)"
                    className="p-1.5 rounded hover:bg-[#121D3A] hover:text-[#FDB827] text-[#9BAAD0] transition-colors flex items-center gap-1 text-xs italic cursor-pointer"
                  >
                    <Italic className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline text-xs">Cursiva</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => insertFormat("<u>", "</u>", "texto subrayado")}
                    title="Subrayado (<u>texto</u>)"
                    className="p-1.5 rounded hover:bg-[#121D3A] hover:text-[#FDB827] text-[#9BAAD0] transition-colors flex items-center gap-1 text-xs underline cursor-pointer"
                  >
                    <Underline className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline text-xs">Subrayado</span>
                  </button>

                  <span className="h-4 w-px bg-[#1D2B4E] mx-1" />

                  <button
                    type="button"
                    onClick={() => insertFormat("### ", "", "Subtítulo")}
                    title="Subtítulo (### Título)"
                    className="p-1.5 rounded hover:bg-[#121D3A] hover:text-[#FDB827] text-[#9BAAD0] transition-colors flex items-center gap-1 text-xs cursor-pointer"
                  >
                    <Heading3 className="w-3.5 h-3.5 text-[#FDB827]" />
                    <span className="hidden sm:inline text-xs">Subtítulo</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => insertFormat("• ", "", "Novedad o elemento")}
                    title="Viñeta (• Elemento)"
                    className="p-1.5 rounded hover:bg-[#121D3A] hover:text-[#FDB827] text-[#9BAAD0] transition-colors flex items-center gap-1 text-xs cursor-pointer"
                  >
                    <List className="w-3.5 h-3.5 text-[#FDB827]" />
                    <span className="hidden sm:inline text-xs">Viñetas</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => insertFormat('> "', '" — Autor', 'Declaración del dugout')}
                    title='Cita (> "Declaración")'
                    className="p-1.5 rounded hover:bg-[#121D3A] hover:text-[#FDB827] text-[#9BAAD0] transition-colors flex items-center gap-1 text-xs cursor-pointer"
                  >
                    <Quote className="w-3.5 h-3.5 text-[#FDB827]" />
                    <span className="hidden sm:inline text-xs">Cita</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => insertFormat("\n---\n", "", "")}
                    title="Línea separadora (---)"
                    className="p-1.5 rounded hover:bg-[#121D3A] hover:text-[#FDB827] text-[#9BAAD0] transition-colors flex items-center gap-1 text-xs cursor-pointer"
                  >
                    <Minus className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline text-xs">Separador</span>
                  </button>
                </div>

                <textarea
                  ref={textareaRef}
                  value={content}
                  onChange={(e) => setContent(e.target.value)}
                  rows={9}
                  placeholder="Escribe aquí tu nota para la fanaticada caraquista... Puedes seleccionar texto y pulsar los botones de arriba para aplicar Negrita, Cursiva, Subrayado, etc."
                  className="w-full px-4 py-3 bg-transparent text-[#F4F7FC] placeholder-[#7F91BD] focus:outline-none text-sm leading-relaxed"
                  required
                />

                <div className="px-3 py-1.5 bg-[#0D152B] border-t border-[#1D2B4E] flex items-center justify-between text-xs text-[#9BAAD0]">
                  <span>
                    Sombrea una palabra o frase y pulsa el botón correspondiente para formatearla.
                  </span>
                  <span className="tabular-data">{content.length} caracteres</span>
                </div>
              </div>
            ) : (
              /* Pestaña de Vista Previa en Vivo */
              <div className="rounded-md border border-[#1D2B4E] bg-[#070B19] p-4 sm:p-5 space-y-4">
                <div className="text-xs font-semibold text-[#FDB827] pb-2 border-b border-[#1D2B4E] flex items-center justify-between">
                  <span>Vista Previa de Publicación</span>
                  <span className="text-[#9BAAD0] font-normal">Así se verá en la NotiCueva</span>
                </div>

                {/* Portada Preview */}
                <div className="relative w-full rounded-md overflow-hidden border border-[#1D2B4E]">
                  {!imageUrl.trim() || imageUrl.trim() === "/assets/logo.png" ? (
                    <div className="relative w-full h-36 sm:h-44 bg-[#121D3A] flex items-center justify-center p-4">
                      <div className="relative w-24 h-24 flex items-center justify-center">
                        <Image
                          src="/assets/logo.png"
                          alt="República Caraquista"
                          fill
                          className="object-contain"
                          unoptimized
                        />
                      </div>
                      <div className="absolute bottom-2 right-3 px-2 py-0.5 rounded bg-[#070B19] border border-[#2A3D6B] text-[11px] text-[#FDB827]">
                        Logo Oficial Caraquista
                      </div>
                    </div>
                  ) : (
                    <div className="relative w-full h-44 sm:h-52 bg-[#070B19]">
                      <Image
                        src={imageUrl.trim()}
                        alt="Portada"
                        fill
                        className="object-cover"
                        unoptimized
                      />
                    </div>
                  )}
                </div>

                {/* Título y Contenido Formateado */}
                <div className="space-y-2">
                  <h2 className="font-display text-lg sm:text-xl font-bold text-[#F4F7FC] leading-snug">
                    {title.trim() || "Título de la nota..."}
                  </h2>
                  <div className="text-xs text-[#9BAAD0] flex items-center gap-2">
                    <span className="text-[#FDB827] font-semibold">Gilberto Méndez</span>
                    <span>•</span>
                    <span>
                      {new Date().toLocaleDateString("es-VE", {
                        day: "numeric",
                        month: "long",
                        year: "numeric",
                      })}
                    </span>
                  </div>
                  <div className="pt-2 font-sans">
                    <FormattedContent
                      content={
                        content ||
                        "El contenido que redactes aparecerá aquí con todo su formato..."
                      }
                    />
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Botón de Publicación */}
          <div className="pt-2 flex items-center justify-end space-x-3">
            {editingPostId && (
              <button
                type="button"
                onClick={resetForm}
                className="px-4 py-2 rounded-md bg-[#121D3A] border border-[#1D2B4E] hover:border-[#2A3D6B] text-[#9BAAD0] hover:text-[#F4F7FC] text-xs font-semibold transition-colors cursor-pointer"
              >
                Cancelar
              </button>
            )}

            <button
              type="submit"
              disabled={isSubmitting}
              className="px-6 py-2.5 rounded-md bg-[#FDB827] hover:bg-[#E5A31A] text-[#070B19] font-bold text-xs transition-colors flex items-center space-x-2 cursor-pointer"
            >
              <Send className="w-3.5 h-3.5" />
              <span>
                {isSubmitting
                  ? "Guardando..."
                  : editingPostId
                  ? "Guardar Cambios"
                  : "Publicar en la NotiCueva"}
              </span>
            </button>
          </div>
        </form>
      </div>

      {/* Gestor de Notas Publicadas */}
      <div className="p-5 sm:p-6 rounded-md bg-[#0D152B] border border-[#1D2B4E] space-y-4">
        <div className="border-b border-[#1D2B4E] pb-3">
          <h3 className="font-display text-base font-bold tracking-wide text-[#F4F7FC]">
            Notas Publicadas ({posts.length})
          </h3>
          <p className="text-xs text-[#9BAAD0]">
            Aquí puedes revisar, editar erratas o eliminar notas anteriores.
          </p>
        </div>

        {posts.length > 0 ? (
          <div className="divide-y divide-[#1D2B4E]">
            {posts.map((p) => (
              <div
                key={p.id}
                className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-[#121D3A]/60 px-2 rounded-md transition-colors"
              >
                <div className="min-w-0 flex-1">
                  <h4 className="text-xs sm:text-sm font-bold text-[#F4F7FC] truncate">
                    {p.title}
                  </h4>
                  <p className="text-xs text-[#9BAAD0] tabular-data">
                    {new Date(p.createdAt).toLocaleDateString("es-VE", {
                      day: "numeric",
                      month: "short",
                      year: "numeric",
                    })} • {p.author}
                  </p>
                </div>

                <div className="flex items-center space-x-2 shrink-0">
                  <button
                    onClick={() => handleEditClick(p)}
                    className="px-2.5 py-1.5 rounded-md bg-[#121D3A] hover:bg-[#101C38] border border-[#1D2B4E] hover:border-[#FDB827]/50 text-[#F4F7FC] hover:text-[#FDB827] text-xs font-medium flex items-center space-x-1 transition-colors cursor-pointer"
                  >
                    <Edit3 className="w-3 h-3" />
                    <span>Editar</span>
                  </button>
                  <button
                    onClick={() => handleDeleteClick(p.id, p.title)}
                    className="px-2.5 py-1.5 rounded-md bg-rose-950/40 hover:bg-rose-900/60 border border-rose-800/40 text-rose-300 text-xs font-medium flex items-center space-x-1 transition-colors cursor-pointer"
                  >
                    <Trash2 className="w-3 h-3" />
                    <span>Eliminar</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="p-6 text-center text-xs text-[#9BAAD0]">
            Aún no hay notas publicadas en la NotiCueva. Utiliza el formulario superior para redactar la primera.
          </div>
        )}
      </div>
        </>
      )}

      {/* Generador de Insights y Tarjetas para 𝕏 (Gemini) */}
      {activeTab === "x-insights" && <XInsightsPanel adminPassword={password} />}

      {/* Generador de Tarjeta Oficial de Lineup (9:16) */}
      {activeTab === "lineup" && <LineupCardGeneratorPanel adminPassword={password} />}

      {/* Panel de Despacho de Notificaciones Web Push */}
      {activeTab === "push" && <PushBroadcastPanel adminPassword={password} />}
    </div>
  );
}
