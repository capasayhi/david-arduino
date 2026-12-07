import React, { Suspense, useMemo, useState } from 'react';
import {
  Activity,
  BookOpen,
  CheckCircle2,
  Code2,
  Eye,
  FileText,
  FlaskConical,
  Loader2,
  Lock,
  LogOut,
  Package,
  ShieldCheck,
} from 'lucide-react';
import {
  AuthorMetadata,
  ExperimentalSlotsState,
  PUBLIC_METADATA,
  PrivateReferenceNote,
  UploadedBenchImage,
} from './manuscript/data';
import { runFullComplianceAudit } from './manuscript/compliance';
import { ManuscriptSheet } from './components/ManuscriptSheet';
import { ManuscriptSidebar } from './components/ManuscriptSidebar';
import { OfficialDocumentsView } from './components/OfficialDocumentsView';
import { SimulationLab } from './components/SimulationLab';
import { CodeAppendicesView } from './components/CodeAppendicesView';
import { AuthorAuthModal, AuthSessionSuccess } from './components/AuthorAuthModal';
import { OFFICIAL_RECAUDOS, ReportDocumentId } from './manuscript/officialDocs';
import type { ProjectBundleResult } from './manuscript/bundleExporter';

const ComplianceAuditView = React.lazy(() =>
  import('./components/ComplianceAuditView').then((m) => ({ default: m.ComplianceAuditView }))
);
const CodeVerificationPanel = React.lazy(() =>
  import('./components/CodeVerificationPanel').then((m) => ({ default: m.CodeVerificationPanel }))
);

type ActiveTab = 'manuscript' | 'simulation' | 'verification' | 'compliance' | 'code';

interface PrivateContextResponse {
  username: string;
  metadata: AuthorMetadata;
  privateUseIaDeclaration: string;
  privateReferences: PrivateReferenceNote[];
}

export default function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('manuscript');
  const [activeReportDoc, setActiveReportDoc] = useState<ReportDocumentId>('informe');
  const [metadata, setMetadata] = useState<AuthorMetadata>(PUBLIC_METADATA);
  const [experimentalSlots, setExperimentalSlots] = useState<ExperimentalSlotsState>({
    fig6BenchPhoto: null,
    fig7SerialPlotter: null,
  });

  // Session token held strictly in JS/React memory (never localStorage/sessionStorage)
  const [authToken, setAuthToken] = useState<string | null>(null);
  const [authUsername, setAuthUsername] = useState<string | null>(null);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [previewAsProfessor, setPreviewAsProfessor] = useState(false);
  const [privateReferences, setPrivateReferences] = useState<PrivateReferenceNote[]>([]);
  const [privateUseIaDeclaration, setPrivateUseIaDeclaration] = useState<string | undefined>(
    undefined
  );

  const [exportingBundle, setExportingBundle] = useState(false);
  const [exportingDocxOnly, setExportingDocxOnly] = useState(false);
  const [lastBundleResult, setLastBundleResult] = useState<ProjectBundleResult | null>(null);
  const [lastDocxOnly, setLastDocxOnly] = useState<string | null>(null);
  const [exportError, setExportError] = useState<string | null>(null);

  const isAuthenticated = Boolean(authToken);
  const isAuthorView = isAuthenticated && !previewAsProfessor;
  const viewMode: 'public' | 'author' = isAuthorView ? 'author' : 'public';

  const complianceChecks = useMemo(
    () => (isAuthorView ? runFullComplianceAudit(metadata) : []),
    [isAuthorView, metadata]
  );
  const passCount = complianceChecks.filter((c) => c.status === 'pass').length;

  const handleUploadSlotImage = (
    slotKey: keyof ExperimentalSlotsState,
    image: UploadedBenchImage | null
  ) => {
    if (!isAuthorView) return;
    setExperimentalSlots((prev) => ({ ...prev, [slotKey]: image }));
  };

  const handleSelectReportDoc = (docId: ReportDocumentId) => {
    setActiveReportDoc(docId);
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  };

  const handleAuthenticated = async (session: AuthSessionSuccess) => {
    setAuthToken(session.token);
    setAuthUsername(session.username);
    setPreviewAsProfessor(false);
    setExportError(null);

    try {
      const res = await fetch('/api/author/private-context', {
        headers: { Authorization: `Bearer ${session.token}` },
        cache: 'no-store',
      });
      if (res.ok) {
        const data = (await res.json()) as PrivateContextResponse;
        setMetadata(data.metadata);
        setPrivateUseIaDeclaration(data.privateUseIaDeclaration);
        setPrivateReferences(data.privateReferences ?? []);
      }
    } catch {
      // Keep current metadata if private-context fetch transiently fails
    }
  };

  const handleLogout = async () => {
    const tokenToRevoke = authToken;
    setAuthToken(null);
    setAuthUsername(null);
    setPreviewAsProfessor(false);
    setMetadata(PUBLIC_METADATA);
    setPrivateReferences([]);
    setPrivateUseIaDeclaration(undefined);
    setLastBundleResult(null);
    setLastDocxOnly(null);
    setExportError(null);
    if (activeTab === 'compliance' || activeTab === 'verification') {
      setActiveTab('manuscript');
    }

    if (tokenToRevoke) {
      try {
        await fetch('/api/auth/logout', {
          method: 'POST',
          headers: { Authorization: `Bearer ${tokenToRevoke}` },
        });
      } catch {
        // Ignore network errors on logout
      }
    }
  };

  const handleToggleProfessorPreview = () => {
    setPreviewAsProfessor((prev) => {
      const next = !prev;
      if (next && (activeTab === 'compliance' || activeTab === 'verification')) {
        setActiveTab('manuscript');
      }
      return next;
    });
  };

  const handleExportCompleteBundle = async () => {
    if (!isAuthorView) return;
    setExportingBundle(true);
    setExportError(null);
    setLastDocxOnly(null);
    try {
      const { exportCompleteProjectBundle } = await import('./manuscript/bundleExporter');
      const result = await exportCompleteProjectBundle(metadata, experimentalSlots, authToken);
      setLastBundleResult(result);
    } catch (err) {
      setExportError(
        err instanceof Error ? err.message : 'Error inesperado al generar el paquete .zip.'
      );
    } finally {
      setExportingBundle(false);
    }
  };

  const handleExportDocxOnly = async () => {
    if (!isAuthorView) return;
    setExportingDocxOnly(true);
    setExportError(null);
    setLastBundleResult(null);
    try {
      const { exportManuscriptToDocx } = await import('./manuscript/docxExporter');
      const savedName = await exportManuscriptToDocx(metadata, experimentalSlots);
      setLastDocxOnly(savedName);
    } catch (err) {
      setExportError(
        err instanceof Error ? err.message : 'Error inesperado al generar el archivo .docx.'
      );
    } finally {
      setExportingDocxOnly(false);
    }
  };

  const handleSelectTab = (tab: ActiveTab) => {
    if (!isAuthorView && (tab === 'compliance' || tab === 'verification')) {
      return;
    }
    setActiveTab(tab);
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  };

  const publicNavItems: Array<{ id: ActiveTab; label: string; icon: React.ReactNode }> = [
    {
      id: 'manuscript',
      label: 'Documento',
      icon: <BookOpen className="w-3.5 h-3.5" aria-hidden="true" />,
    },
    {
      id: 'simulation',
      label: 'Simulador 3D',
      icon: <Activity className="w-3.5 h-3.5" aria-hidden="true" />,
    },
    {
      id: 'code',
      label: 'Código Fuente',
      icon: <Code2 className="w-3.5 h-3.5" aria-hidden="true" />,
    },
  ];

  const authorNavItems: Array<{ id: ActiveTab; label: string; icon: React.ReactNode }> = [
    ...publicNavItems,
    {
      id: 'verification',
      label: 'Verificación',
      icon: <FlaskConical className="w-3.5 h-3.5" aria-hidden="true" />,
    },
    {
      id: 'compliance',
      label: `Normativa (${passCount}/${complianceChecks.length})`,
      icon: <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />,
    },
  ];

  const navItems = isAuthorView ? authorNavItems : publicNavItems;

  return (
    <div
      className="min-h-screen bg-[#F5F2EB] text-[#1C1917] flex flex-col"
      data-view-mode={viewMode}
    >
      {/* Top 3-Zone Bar */}
      <header className="sticky top-0 z-30 bg-[#FAF9F6]/95 border-b border-[#E5DFD5]">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-6">
          {/* Zone 1: Single-line Wordmark */}
          <span className="font-display text-base font-semibold tracking-tight text-[#1C1917] whitespace-nowrap shrink-0">
            Levitador Magnético 2D
          </span>

          {/* Zone 2: Navigation Tabs */}
          <nav
            aria-label="Vistas principales"
            className="hidden md:flex items-center gap-1 bg-[#EFECE4] p-1 rounded-lg"
          >
            {navItems.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelectTab(item.id)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  activeTab === item.id
                    ? 'bg-white text-[#1C1917] shadow-xs'
                    : 'text-[#57534E] hover:text-[#1C1917]'
                }`}
              >
                {item.icon}
                {item.label}
              </button>
            ))}
          </nav>

          {/* Zone 3: Single Primary Action */}
          <div className="flex items-center shrink-0">
            {isAuthorView ? (
              <button
                type="button"
                onClick={handleExportCompleteBundle}
                disabled={exportingBundle}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium bg-[#1E3A8A] hover:bg-[#172E6E] disabled:opacity-60 text-white rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                title="Descargar paquete ZIP con el manuscrito .docx, 3 recaudos PDF, firmware ATmega328P (.ino), script RK4 (.py) y 7 figuras PNG"
              >
                {exportingBundle ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                ) : (
                  <Package className="w-3.5 h-3.5" aria-hidden="true" />
                )}
                Descargar Paquete (.zip)
              </button>
            ) : isAuthenticated && previewAsProfessor ? (
              <button
                type="button"
                onClick={handleToggleProfessorPreview}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium bg-[#1E3A8A] hover:bg-[#172E6E] text-white rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
                Volver a Modo Autor
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setAuthModalOpen(true)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-[#44403C] bg-white border border-[#D6CFC3] hover:bg-[#EFECE4] hover:text-[#1C1917] rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Lock className="w-3.5 h-3.5" aria-hidden="true" />
                Acceso Autor
              </button>
            )}
          </div>
        </div>

        {/* Mobile navigation strip */}
        <div className="md:hidden border-t border-[#E5DFD5] px-3 py-1.5 flex items-center gap-1 overflow-x-auto bg-[#FAF9F6]">
          {navItems.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => handleSelectTab(item.id)}
              className={`inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded-md whitespace-nowrap shrink-0 cursor-pointer ${
                activeTab === item.id
                  ? 'bg-[#1E3A8A] text-white'
                  : 'text-[#57534E] bg-[#EFECE4]'
              }`}
            >
              {item.icon}
              {item.label}
            </button>
          ))}
        </div>
      </header>

      {/* Author workspace toolbar (rendered ONLY when authenticated in Author View) */}
      {isAuthorView && (
        <div className="bg-[#EFECE4] border-b border-[#DED8CE]">
          <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-2 flex flex-wrap items-center justify-between gap-3 text-xs">
            <div className="flex flex-wrap items-center gap-2 text-[#44403C]">
              <span className="font-semibold text-[#1C1917]">Modo Autor</span>
              <span aria-hidden="true">·</span>
              <span>Sesión: {authUsername}</span>
              <span aria-hidden="true">·</span>
              <span className="text-[#57534E]">
                El paquete .zip incluye .docx + 3 recaudos PDF + firmware .ino + script RK4 .py + 7 figuras PNG
              </span>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={handleExportDocxOnly}
                disabled={exportingDocxOnly}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium text-[#44403C] bg-white border border-[#D6CFC3] hover:bg-[#FAF9F6] rounded-md transition-colors whitespace-nowrap cursor-pointer"
              >
                {exportingDocxOnly ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                ) : (
                  <FileText className="w-3.5 h-3.5" aria-hidden="true" />
                )}
                Solo .docx
              </button>
              <button
                type="button"
                onClick={handleToggleProfessorPreview}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium text-[#44403C] bg-white border border-[#D6CFC3] hover:bg-[#FAF9F6] rounded-md transition-colors whitespace-nowrap cursor-pointer"
              >
                <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                Vista Profesor
              </button>
              <button
                type="button"
                onClick={handleLogout}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium text-[#9A3412] bg-white border border-[#FECACA] hover:bg-[#FEF2F2] rounded-md transition-colors whitespace-nowrap cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
                Cerrar sesión
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Export confirmation / error banner (Author View only) */}
      {isAuthorView && (lastBundleResult || lastDocxOnly || exportError) && (
        <div className="max-w-[1440px] w-full mx-auto px-4 sm:px-6 pt-3">
          {lastBundleResult && (
            <div
              role="status"
              className="bg-[#F0FDF4] border border-[#BBF7D0] px-4 py-2.5 text-xs text-[#14532D] flex items-start justify-between gap-4"
            >
              <div className="flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                <div>
                  <p>
                    Paquete completo generado ({lastBundleResult.fileCount} archivos):{' '}
                    <strong className="font-code">{lastBundleResult.zipFilename}</strong>
                  </p>
                  <p className="mt-0.5 text-[11px] text-[#166534]">
                    Incluye: <code className="font-code">{lastBundleResult.docxFilename}</code>,{' '}
                    <code className="font-code">recaudos/</code> (3 PDF firmados),{' '}
                    <code className="font-code">firmware_levitador_atmega328p.ino</code>,{' '}
                    <code className="font-code">verificacion_rk4_levitador.py</code>, 7 figuras PNG y{' '}
                    <code className="font-code">LEEME_PAQUETE.txt</code>.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setLastBundleResult(null)}
                className="text-[11px] underline shrink-0 cursor-pointer"
              >
                Cerrar
              </button>
            </div>
          )}

          {lastDocxOnly && (
            <div
              role="status"
              className="bg-[#F0FDF4] border border-[#BBF7D0] px-4 py-2 text-xs text-[#14532D] flex items-center justify-between gap-4"
            >
              <span className="inline-flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                Documento Word generado:{' '}
                <strong className="font-code">{lastDocxOnly}</strong>
              </span>
              <button
                type="button"
                onClick={() => setLastDocxOnly(null)}
                className="text-[11px] underline shrink-0 cursor-pointer"
              >
                Cerrar
              </button>
            </div>
          )}

          {exportError && (
            <div
              role="alert"
              className="bg-[#FEF2F2] border border-[#FECACA] px-4 py-2 text-xs text-[#9A3412]"
            >
              {exportError}
            </div>
          )}
        </div>
      )}

      {/* Main Workspace */}
      <main className="flex-1 max-w-[1440px] w-full mx-auto px-4 sm:px-6 py-6">
        {activeTab === 'manuscript' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-3 lg:sticky lg:top-20">
              <ManuscriptSidebar
                mode={viewMode}
                activeDoc={activeReportDoc}
                onSelectDoc={handleSelectReportDoc}
                metadata={metadata}
                onChangeMetadata={setMetadata}
                experimentalSlots={experimentalSlots}
                privateReferences={isAuthorView ? privateReferences : []}
              />
            </div>
            <div className="lg:col-span-9 space-y-4">
              {/* Barra rápida de documentos del expediente */}
              <div
                role="tablist"
                aria-label="Selección de documento del informe"
                className="max-w-[816px] mx-auto bg-white border border-[#DED8CE] p-1.5 flex items-center gap-1 overflow-x-auto"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={activeReportDoc === 'informe'}
                  onClick={() => handleSelectReportDoc('informe')}
                  className={`px-3 py-1.5 text-xs font-medium rounded-xs whitespace-nowrap transition-colors cursor-pointer ${
                    activeReportDoc === 'informe'
                      ? 'bg-[#1E3A8A] text-white'
                      : 'text-[#44403C] hover:bg-[#FAF9F6] hover:text-[#1C1917]'
                  }`}
                >
                  Informe Principal
                </button>
                {OFFICIAL_RECAUDOS.map((rec) => (
                  <button
                    key={rec.id}
                    type="button"
                    role="tab"
                    aria-selected={activeReportDoc === rec.id}
                    onClick={() => handleSelectReportDoc(rec.id)}
                    className={`px-3 py-1.5 text-xs font-medium rounded-xs whitespace-nowrap transition-colors cursor-pointer ${
                      activeReportDoc === rec.id
                        ? 'bg-[#1E3A8A] text-white'
                        : 'text-[#44403C] hover:bg-[#FAF9F6] hover:text-[#1C1917]'
                    }`}
                  >
                    {rec.shortLabel}
                  </button>
                ))}
              </div>

              {activeReportDoc === 'informe' ? (
                <ManuscriptSheet
                  mode={viewMode}
                  metadata={metadata}
                  experimentalSlots={experimentalSlots}
                  onUploadSlotImage={handleUploadSlotImage}
                  privateUseIaDeclaration={privateUseIaDeclaration}
                />
              ) : (
                <OfficialDocumentsView
                  docId={activeReportDoc}
                  mode={viewMode}
                  authToken={authToken}
                />
              )}
            </div>
          </div>
        )}

        {activeTab === 'simulation' && <SimulationLab />}

        {activeTab === 'code' && <CodeAppendicesView mode={viewMode} />}

        {isAuthorView && activeTab === 'verification' && (
          <Suspense
            fallback={
              <div className="py-12 text-center text-xs text-[#57534E]">
                Cargando suite de verificación...
              </div>
            }
          >
            <CodeVerificationPanel />
          </Suspense>
        )}

        {isAuthorView && activeTab === 'compliance' && (
          <Suspense
            fallback={
              <div className="py-12 text-center text-xs text-[#57534E]">
                Cargando auditoría normativa...
              </div>
            }
          >
            <ComplianceAuditView checks={complianceChecks} />
          </Suspense>
        )}
      </main>

      {/* Author Authentication Modal */}
      <AuthorAuthModal
        open={authModalOpen}
        onClose={() => setAuthModalOpen(false)}
        onAuthenticated={handleAuthenticated}
      />
    </div>
  );
}
