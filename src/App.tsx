import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Award,
  BookOpen,
  Building2,
  Calculator,
  CheckCircle2,
  ChevronRight,
  Compass,
  Crown,
  Database,
  FileSpreadsheet,
  FolderKanban,
  GraduationCap,
  Info,
  Landmark,
  LayoutDashboard,
  LogOut,
  MailCheck,
  Menu,
  Printer,
  School,
  UserPlus,
  X,
} from 'lucide-react';
import { AboutModal } from './components/AboutModal.tsx';
import { AdminTokenPage } from './components/AdminTokenPage.tsx';
import { AuthPortalPage } from './components/AuthPortalPage.tsx';
import { CentralizedInputForm } from './components/CentralizedInputForm.tsx';
import { CheckoutPageView } from './components/CheckoutPageView.tsx';
import { ComplianceInfoModal, type ComplianceTab } from './components/ComplianceInfoModal.tsx';
import { CpnsCatSimulatorView } from './components/CpnsCatSimulatorView.tsx';
import { DashboardSummaryPanel } from './components/DashboardSummaryPanel.tsx';
import { DocumentCatalogView } from './components/DocumentCatalogView.tsx';
import { DocumentWorkspaceView } from './components/DocumentWorkspaceView.tsx';
import { EkstrakurikulerWorkspace } from './components/EkstrakurikulerWorkspace.tsx';
import { InvoicePageView } from './components/InvoicePageView.tsx';
import { KokurikulerWorkspace } from './components/KokurikulerWorkspace.tsx';
import { LegalAndContactPage } from './components/LegalAndContactPage.tsx';
import { OperatorSuratView } from './components/OperatorSuratView.tsx';
import { PackageCatalogView } from './components/PackageCatalogView.tsx';
import { PpdbModuleView } from './components/PpdbModuleView.tsx';
import { PrincipalSamplePackModal } from './components/PrincipalSamplePackModal.tsx';
import { PublicLandingPage } from './components/PublicLandingPage.tsx';
import { QrisPaymentModal } from './components/QrisPaymentModal.tsx';
import { RoleSelectionPage } from './components/RoleSelectionPage.tsx';
import {
  RuangAdminPage,
  type AdminBypassSessionState,
} from './components/RuangAdminPage.tsx';
import {
  SampleDocumentPreviewModal,
  type SampleDocKind,
} from './components/SampleDocumentPreviewModal.tsx';
import {
  SiapBosWorkspace,
  type SiapbosWorkspaceTab,
} from './components/SiapBosWorkspace.tsx';
import { SiteFooter, type FooterTargetPath } from './components/SiteFooter.tsx';
import { SkbCatSimulatorView } from './components/SkbCatSimulatorView.tsx';
import { TkaExamView } from './components/TkaExamView.tsx';
import { TkaExaminerRoomView } from './components/TkaExaminerRoomView.tsx';
import { TokenValidationModal } from './components/TokenValidationModal.tsx';
import { ArrowLeft } from 'lucide-react';
import {
  getCatalogPackageById,
  type SipaduCatalogPackageId,
} from '../shared/sipaduPackages.ts';
import { SKB_KISI_KISI_CATALOG } from '../shared/skbKisiKisi.ts';
import { useSchoolContext } from './context/SchoolContext.tsx';
import { blankOr, getCategoriesForRole, hydrateAllDocuments } from './data/schoolTemplates.ts';
import {
  loadCpnsParticipantSession,
  saveCpnsParticipantSession,
} from './utils/cpnsSessionStorage.ts';
import type {
  AuthUserSession,
  DocumentCategory,
  DocumentTier,
  HydratedAdminDocument,
  PaymentSku,
  UserRole,
  VerifiedPaymentReceipt,
} from './types/schoolAdmin.ts';
import {
  getInstitutionalTerminology,
  isTeacherSubjectRestricted,
} from './utils/schoolGovernance.ts';
import {
  computeSchoolKey,
  doesSubscriptionCoverScope,
  getSubscriptionDaysRemaining,
  isSubscriptionActive,
  isSubscriptionSku,
  TIER_INFO,
} from './utils/schoolPricing.ts';
import {
  buildQuickWorkspaceSession,
  loadAuthSession,
  loadDocReceiptsMap,
  loadSchoolSubscriptions,
  loadWorkspaceState,
  removeDocReceiptForId,
  saveAuthSession,
  saveDocReceiptsForIds,
  saveSchoolSubscriptions,
  saveWorkspaceState,
} from './utils/schoolStorage.ts';
import {
  createClientEmptyWorkspace,
  fetchSiapbosWorkspaceFromCloud,
  hydrateWorkspaceWithSchoolContext,
  loadLocalSiapbosWorkspace,
  resolveSiapbosSchoolKey,
} from './utils/siapbosClient.ts';
import type { SiapbosCloudWorkspace } from '../shared/siapbosTypes.ts';

interface PaymentModalRequest {
  open: boolean;
  initialSku: PaymentSku;
  ownerScope: UserRole;
  documentId: string;
  itemTitle: string;
  pendingActionLabel: string;
  queuedAction?: {
    scopedDocumentId: string;
    action: 'print' | 'pdf' | 'docx';
  };
}

export default function App() {
  const {
    schoolSettings,
    masterTeachers,
    masterStudents,
    teacherRoleInput,
    principalDocs,
    ppdbApplicants,
    paperSize,
    activeContext,
    updatePaperSize,
    fetchAndSyncByNpsn,
  } = useSchoolContext();

  // Persistent one-time session so users do not re-enter credentials on every feature/reload
  const [authSession, setAuthSession] = useState<{
    user: AuthUserSession;
    sessionToken: string;
  } | null>(() => {
    const saved = loadAuthSession();
    if (saved) return saved;
    if (typeof window !== 'undefined') {
      const p = window.location.pathname.toLowerCase();
      if (p.startsWith('/siapbos')) {
        const quick = buildQuickWorkspaceSession('siapbos', schoolSettings);
        saveAuthSession(quick);
        return quick;
      }
      if (p.startsWith('/operator')) {
        const quick = buildQuickWorkspaceSession('operator', schoolSettings);
        saveAuthSession(quick);
        return quick;
      }
      if (p.startsWith('/workspace') || p.startsWith('/generator')) {
        const quick = buildQuickWorkspaceSession(
          p.startsWith('/generator') ? 'teacher' : 'principal',
          schoolSettings
        );
        saveAuthSession(quick);
        return quick;
      }
    }
    return null;
  });
  const [activeRole, setActiveRole] = useState<UserRole | null>(() => {
    if (typeof window !== 'undefined') {
      const p = window.location.pathname.toLowerCase();
      if (p.startsWith('/siapbos')) return 'siapbos';
      if (p.startsWith('/operator')) return 'operator';
      if (p.startsWith('/generator')) return 'teacher';
    }
    return loadWorkspaceState().role;
  });
  const [workspaceSection, setWorkspaceSection] = useState<
    'docs' | 'ppdb' | 'kokurikuler' | 'ekstrakurikuler' | 'surat' | 'siapbos'
  >(() => {
    if (typeof window !== 'undefined') {
      const p = window.location.pathname.toLowerCase();
      if (p.startsWith('/siapbos')) return 'siapbos';
      if (p.startsWith('/operator')) return 'surat';
      if (p.startsWith('/generator')) return 'docs';
    }
    return loadWorkspaceState().section;
  });
  const [siapbosTab, setSiapbosTab] = useState<SiapbosWorkspaceTab>('katalog');

  const [docReceipts, setDocReceipts] = useState<Record<string, VerifiedPaymentReceipt>>(() =>
    loadDocReceiptsMap()
  );
  const [subscriptions, setSubscriptions] = useState<VerifiedPaymentReceipt[]>(() =>
    loadSchoolSubscriptions()
  );

  const [activeCategory, setActiveCategory] = useState<DocumentCategory>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedTemplateId, setSelectedTemplateId] = useState<string | null>(null);
  const [pendingQueuedAction, setPendingQueuedAction] = useState<{
    scopedDocumentId: string;
    action: 'print' | 'pdf' | 'docx';
  } | null>(null);

  // Master Admin Bypass session held strictly in React memory (never persisted to browser storage)
  const [adminBypassSession, setAdminBypassSession] = useState<AdminBypassSessionState | null>(
    null
  );
  const isAdminVipActive = Boolean(adminBypassSession?.bypassToken);

  type PortalRoute =
    | 'portal'
    | 'sipadu'
    | 'cpns'
    | 'skb'
    | 'tka'
    | 'tka-penguji'
    | 'admin-token'
    | 'ruang-admin'
    | 'paket'
    | 'checkout'
    | 'invoice'
    | 'privacy'
    | 'terms'
    | 'contact';

  const parseLocationRoute = (): {
    route: PortalRoute;
    invoiceCode?: string;
    packageId?: SipaduCatalogPackageId | null;
  } => {
    if (typeof window === 'undefined') return { route: 'portal' };
    const pathname = window.location.pathname.toLowerCase();
    const combined = `${pathname} ${window.location.hash}`.toLowerCase();

    if (pathname.startsWith('/ruang-admin')) return { route: 'ruang-admin' };
    if (pathname.startsWith('/admin-token')) return { route: 'admin-token' };
    if (pathname.startsWith('/tka/penguji')) return { route: 'tka-penguji' };
    if (pathname.startsWith('/tka')) return { route: 'tka' };
    if (pathname.startsWith('/skb')) return { route: 'skb' };
    if (pathname.startsWith('/cpns')) return { route: 'cpns' };
    if (pathname.startsWith('/invoice/')) {
      const code = decodeURIComponent(window.location.pathname.slice('/invoice/'.length)).split('/')[0];
      if (code) return { route: 'invoice', invoiceCode: code.toUpperCase() };
    }
    if (pathname === '/invoice') {
      const params = new URLSearchParams(window.location.search);
      const queryCode =
        params.get('merchantOrderId') ||
        params.get('orderCode') ||
        params.get('id') ||
        window.sessionStorage.getItem('sipadu_last_invoice_code') ||
        '';
      if (queryCode.trim()) {
        return { route: 'invoice', invoiceCode: queryCode.trim().toUpperCase() };
      }
    }
    if (pathname.startsWith('/checkout')) {
      const pkgParam = new URLSearchParams(window.location.search).get('paket');
      const matched = getCatalogPackageById(pkgParam);
      return { route: 'checkout', packageId: matched?.id ?? null };
    }
    if (pathname.startsWith('/paket') || pathname.startsWith('/harga')) {
      return { route: 'paket' };
    }
    if (pathname.startsWith('/privacy-policy') || pathname.startsWith('/kebijakan-privasi')) {
      return { route: 'privacy' };
    }
    if (pathname.startsWith('/terms') || pathname.startsWith('/syarat-ketentuan')) {
      return { route: 'terms' };
    }
    if (pathname.startsWith('/contact') || pathname.startsWith('/kontak')) {
      return { route: 'contact' };
    }
    if (
      pathname.startsWith('/siapbos') ||
      pathname.startsWith('/operator') ||
      pathname.startsWith('/generator') ||
      combined.includes('/workspace') ||
      combined.includes('login') ||
      combined.includes('masuk') ||
      combined.includes('register') ||
      combined.includes('daftar')
    ) {
      return { route: 'sipadu' };
    }
    return { route: 'portal' };
  };

  const initialParsed = parseLocationRoute();

  const [portalRoute, setPortalRoute] = useState<PortalRoute>(initialParsed.route);
  const [selectedCheckoutPackageId, setSelectedCheckoutPackageId] =
    useState<SipaduCatalogPackageId | null>(initialParsed.packageId ?? null);
  const [activeInvoiceOrderCode, setActiveInvoiceOrderCode] = useState<string>(
    initialParsed.invoiceCode ?? ''
  );
  const [activeInvoiceToken, setActiveInvoiceToken] = useState<string | null>(null);

  const [showAuthPortal, setShowAuthPortal] = useState<'register' | 'login' | null>(() => {
    if (typeof window === 'undefined') return null;
    const path = `${window.location.pathname} ${window.location.hash}`.toLowerCase();
    if (path.includes('login') || path.includes('masuk')) return 'login';
    if (path.includes('register') || path.includes('daftar')) return 'register';
    return null;
  });
  const [pendingTargetRole, setPendingTargetRole] = useState<{
    role: UserRole;
    section?: 'docs' | 'ppdb' | 'kokurikuler' | 'ekstrakurikuler' | 'surat' | 'siapbos';
  } | null>(() => {
    if (typeof window === 'undefined') return null;
    const p = window.location.pathname.toLowerCase();
    if (p.startsWith('/siapbos')) return { role: 'siapbos', section: 'siapbos' };
    if (p.startsWith('/operator')) return { role: 'operator', section: 'surat' };
    return null;
  });
  const [complianceTab, setComplianceTab] = useState<ComplianceTab | null>(null);
  const [sampleDocKind, setSampleDocKind] = useState<SampleDocKind | null>(null);
  const [principalSampleId, setPrincipalSampleId] = useState<string | null>(null);
  const [tokenValidationOpen, setTokenValidationOpen] = useState(false);
  const [paymentModal, setPaymentModal] = useState<PaymentModalRequest | null>(null);
  const [aboutOpen, setAboutOpen] = useState(false);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [printNotice, setPrintNotice] = useState<string | null>(null);

  const navigatePortal = useCallback(
    (
      nextRoute: PortalRoute,
      options?: {
        targetPath?: string;
        hash?: string;
        packageId?: SipaduCatalogPackageId | null;
        orderCode?: string;
        invoiceToken?: string | null;
      }
    ) => {
      if (options?.packageId !== undefined) {
        setSelectedCheckoutPackageId(options.packageId);
      }
      if (options?.orderCode !== undefined) {
        setActiveInvoiceOrderCode(options.orderCode);
      }
      if (options?.invoiceToken !== undefined) {
        setActiveInvoiceToken(options.invoiceToken);
      }

      setPortalRoute(nextRoute);
      if (typeof window !== 'undefined') {
        const defaultPath =
          nextRoute === 'ruang-admin'
            ? '/ruang-admin'
            : nextRoute === 'admin-token'
              ? '/admin-token'
              : nextRoute === 'tka-penguji'
                ? '/tka/penguji'
                : nextRoute === 'tka'
                  ? '/tka'
                  : nextRoute === 'skb'
                    ? '/skb'
                    : nextRoute === 'cpns'
                      ? '/cpns'
                  : nextRoute === 'paket'
                    ? '/paket'
                    : nextRoute === 'checkout'
                      ? '/checkout'
                      : nextRoute === 'invoice'
                        ? `/invoice/${encodeURIComponent(options?.orderCode || '')}`
                        : nextRoute === 'privacy'
                          ? '/privacy-policy'
                          : nextRoute === 'terms'
                            ? '/terms'
                            : nextRoute === 'contact'
                              ? '/contact'
                              : nextRoute === 'sipadu'
                                ? '/workspace'
                                : '/';
        const targetUrl =
          (options?.targetPath || defaultPath) +
          (options?.hash ? `#${options.hash.replace(/^#/, '')}` : '');

        if (window.location.pathname + window.location.hash !== targetUrl) {
          window.history.pushState({ portalRoute: nextRoute }, '', targetUrl);
        }

        if (options?.hash) {
          window.setTimeout(() => {
            const el = document.getElementById(options.hash!.replace(/^#/, ''));
            if (el) {
              el.scrollIntoView({ behavior: 'smooth' });
            }
          }, 80);
        } else {
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }
      }
    },
    []
  );

  const handleNavigateFooterPath = useCallback(
    (path: FooterTargetPath, hash?: string) => {
      switch (path) {
        case '/paket':
          navigatePortal('paket', { hash });
          break;
        case '/checkout':
          navigatePortal('checkout', { hash });
          break;
        case '/privacy-policy':
          navigatePortal('privacy', { hash });
          break;
        case '/terms':
          navigatePortal('terms', { hash });
          break;
        case '/contact':
          navigatePortal('contact', { hash });
          break;
        default:
          navigatePortal('portal', { hash });
          break;
      }
    },
    [navigatePortal]
  );

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const onPopState = () => {
      const parsed = parseLocationRoute();
      setPortalRoute(parsed.route);
      if (parsed.packageId !== undefined) setSelectedCheckoutPackageId(parsed.packageId);
      if (parsed.invoiceCode) setActiveInvoiceOrderCode(parsed.invoiceCode);
      const p = window.location.pathname.toLowerCase();
      if (p.startsWith('/siapbos')) {
        ensureQuickSession('siapbos');
        setActiveRole('siapbos');
        setWorkspaceSection('siapbos');
        setPendingTargetRole(null);
      } else if (p.startsWith('/operator')) {
        ensureQuickSession('operator');
        setActiveRole('operator');
        setWorkspaceSection('surat');
        setPendingTargetRole(null);
      } else if (p.startsWith('/generator')) {
        ensureQuickSession('teacher');
        setActiveRole('teacher');
        setWorkspaceSection('docs');
        setPendingTargetRole(null);
      } else if (parsed.route === 'portal') {
        setPendingTargetRole(null);
      }
    };
    const onCustomNavigate = (ev: Event) => {
      const custom = ev as CustomEvent<{ path?: FooterTargetPath; hash?: string }>;
      if (custom.detail?.path) {
        handleNavigateFooterPath(custom.detail.path, custom.detail.hash);
      }
    };
    window.addEventListener('popstate', onPopState);
    window.addEventListener('sipadu:navigate', onCustomNavigate);
    return () => {
      window.removeEventListener('popstate', onPopState);
      window.removeEventListener('sipadu:navigate', onCustomNavigate);
    };
  }, [handleNavigateFooterPath]);

  // Auto-sync 8-digit ?npsn=XXXXXXXX parameter from landing page form
  const npsnQueryRanRef = useRef(false);
  useEffect(() => {
    if (npsnQueryRanRef.current || typeof window === 'undefined') return;
    const rawNpsn = new URLSearchParams(window.location.search).get('npsn') || '';
    const clean = rawNpsn.replace(/\D+/g, '');
    if (clean.length === 8) {
      npsnQueryRanRef.current = true;
      void fetchAndSyncByNpsn(clean);
    }
  }, [fetchAndSyncByNpsn]);

  // Clean up expired subscriptions automatically
  useEffect(() => {
    const validOnly = subscriptions.filter((sub) => isSubscriptionActive(sub));
    if (validOnly.length !== subscriptions.length) {
      setSubscriptions(validOnly);
      saveSchoolSubscriptions(validOnly);
    }
  }, [subscriptions]);

  // Re-verify stored subscriptions against QRIS server on mount
  useEffect(() => {
    if (isAdminVipActive) return;
    const currentSubs = loadSchoolSubscriptions();
    if (currentSubs.length === 0) return;
    let cancelled = false;
    void (async () => {
      const verifiedResults: VerifiedPaymentReceipt[] = [];
      for (const sub of currentSubs) {
        try {
          const res = await fetch(
            `/api/check-payment-status?merchantOrderId=${encodeURIComponent(
              sub.merchantOrderId
            )}&documentId=${encodeURIComponent(sub.documentId)}&receiptToken=${encodeURIComponent(
              sub.receiptToken
            )}`,
            { method: 'GET', cache: 'no-store' }
          );
          const json = (await res.json().catch(() => ({}))) as {
            ok?: boolean;
            data?: { status?: string; statusCode?: string };
          };
          if (res.ok && json.ok && json.data?.status === 'PAID' && json.data?.statusCode === '00') {
            verifiedResults.push(sub);
          }
        } catch {
          verifiedResults.push(sub);
        }
      }
      if (!cancelled) {
        setSubscriptions(verifiedResults);
        saveSchoolSubscriptions(verifiedResults);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const schoolKey = useMemo(
    () => computeSchoolKey(activeContext.npsn, activeContext.schoolName),
    [activeContext.npsn, activeContext.schoolName]
  );

  const siapbosSchoolKey = useMemo(
    () =>
      resolveSiapbosSchoolKey(
        activeContext.npsn,
        activeContext.schoolName,
        authSession?.user.userId
      ),
    [activeContext.npsn, activeContext.schoolName, authSession?.user.userId]
  );

  const [siapbosWorkspace, setSiapbosWorkspace] = useState<SiapbosCloudWorkspace>(() => {
    const base =
      loadLocalSiapbosWorkspace('default-school') ?? createClientEmptyWorkspace('default-school');
    return hydrateWorkspaceWithSchoolContext(base, schoolSettings, masterTeachers, principalDocs);
  });
  const [siapbosCloudSynced, setSiapbosCloudSynced] = useState(false);

  // Hydrate SIAPBOS workspace from localStorage & cloud whenever schoolKey changes
  useEffect(() => {
    let cancelled = false;
    const localFirst =
      loadLocalSiapbosWorkspace(siapbosSchoolKey) ?? createClientEmptyWorkspace(siapbosSchoolKey);
    setSiapbosWorkspace(
      hydrateWorkspaceWithSchoolContext(localFirst, schoolSettings, masterTeachers, principalDocs)
    );

    void (async () => {
      const { workspace, cloudAvailable } = await fetchSiapbosWorkspaceFromCloud(siapbosSchoolKey);
      if (!cancelled) {
        setSiapbosWorkspace(
          hydrateWorkspaceWithSchoolContext(workspace, schoolSettings, masterTeachers, principalDocs)
        );
        setSiapbosCloudSynced(cloudAvailable);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [siapbosSchoolKey]);

  // Keep SIAPBOS profile defaults gently synced with SchoolContext changes without overwriting user edits
  useEffect(() => {
    setSiapbosWorkspace((prev) =>
      hydrateWorkspaceWithSchoolContext(prev, schoolSettings, masterTeachers, principalDocs)
    );
  }, [schoolSettings, masterTeachers, principalDocs]);

  const effectiveRole: UserRole = activeRole ?? 'principal';
  const term = useMemo(
    () => getInstitutionalTerminology(activeContext.jenjang),
    [activeContext.jenjang]
  );
  const subjectRestriction = useMemo(() => {
    if (activeRole !== 'teacher') {
      return { restricted: false };
    }
    return isTeacherSubjectRestricted(
      activeContext.activeTeacher.jenjang,
      activeContext.teacherType,
      activeContext.activeTeacher.mataPelajaran
    );
  }, [activeRole, activeContext]);

  const hydratedDocuments = useMemo(() => {
    if (!activeRole || activeRole === 'operator' || activeRole === 'siapbos') return [];
    return hydrateAllDocuments(activeRole, activeContext);
  }, [activeRole, activeContext]);

  const categories = useMemo(
    () => getCategoriesForRole(effectiveRole),
    [effectiveRole]
  );

  const selectedDocument = useMemo(() => {
    if (!selectedTemplateId) return null;
    return hydratedDocuments.find((d) => d.id === selectedTemplateId) ?? null;
  }, [hydratedDocuments, selectedTemplateId]);

  const hasActiveSubscriptionForRole = useMemo(
    () =>
      isAdminVipActive ||
      subscriptions.some((sub) =>
        doesSubscriptionCoverScope(sub, effectiveRole, Date.now(), activeContext)
      ),
    [isAdminVipActive, effectiveRole, subscriptions, activeContext]
  );

  const activeScopedSub = useMemo(
    () =>
      subscriptions.find(
        (sub) =>
          sub.sku === 'SCHOOL_ALL_IN_ONE' &&
          doesSubscriptionCoverScope(sub, effectiveRole, Date.now(), activeContext)
      ) ??
      subscriptions.find((sub) =>
        doesSubscriptionCoverScope(sub, effectiveRole, Date.now(), activeContext)
      ) ??
      null,
    [effectiveRole, subscriptions, activeContext]
  );

  const subscriptionDaysLeft = useMemo(
    () => getSubscriptionDaysRemaining(activeScopedSub),
    [activeScopedSub]
  );

  const hasDocxAccess = useMemo(
    () =>
      isAdminVipActive ||
      subscriptions.some(
        (sub) =>
          sub.sku === 'SCHOOL_ALL_IN_ONE' &&
          doesSubscriptionCoverScope(sub, effectiveRole, Date.now(), activeContext)
      ),
    [isAdminVipActive, subscriptions, effectiveRole, activeContext]
  );

  const isDocUnlocked = useCallback(
    (
      scopedDocumentId: string,
      docOwnerScope?: 'principal' | 'teacher',
      docTier?: DocumentTier
    ): boolean => {
      if (isAdminVipActive) {
        return true;
      }
      const targetScope =
        docOwnerScope ?? (effectiveRole === 'teacher' ? 'teacher' : 'principal');
      if (targetScope === 'teacher' && subjectRestriction.restricted) {
        return false;
      }
      if (docTier === 'FREE') {
        return true;
      }
      if (
        subscriptions.some((sub) =>
          doesSubscriptionCoverScope(sub, targetScope, Date.now(), activeContext)
        )
      ) {
        return true;
      }
      const receipt = docReceipts[scopedDocumentId];
      if (!receipt || !receipt.receiptToken) return false;
      return (
        receipt.documentId === scopedDocumentId ||
        (Array.isArray(receipt.unlockedDocumentIds) &&
          receipt.unlockedDocumentIds.includes(scopedDocumentId))
      );
    },
    [
      isAdminVipActive,
      docReceipts,
      effectiveRole,
      subscriptions,
      activeContext,
      subjectRestriction.restricted,
    ]
  );

  // Re-verify single-document receipt when viewing a locked/unlocked document
  useEffect(() => {
    if (
      isAdminVipActive ||
      !selectedDocument ||
      selectedDocument.tier === 'FREE' ||
      isDocUnlocked(selectedDocument.scopedDocumentId, selectedDocument.ownerScope, selectedDocument.tier) ===
        false
    ) {
      return;
    }
    if (
      subscriptions.some((sub) =>
        doesSubscriptionCoverScope(sub, selectedDocument.ownerScope, Date.now(), activeContext)
      )
    ) {
      return;
    }
    const stored = docReceipts[selectedDocument.scopedDocumentId];
    if (!stored || !stored.receiptToken) return;
    let cancelled = false;
    void (async () => {
      try {
        const res = await fetch(
          `/api/check-payment-status?merchantOrderId=${encodeURIComponent(
            stored.merchantOrderId
          )}&documentId=${encodeURIComponent(selectedDocument.scopedDocumentId)}&receiptToken=${encodeURIComponent(
            stored.receiptToken
          )}`,
          { method: 'GET', cache: 'no-store' }
        );
        const json = (await res.json().catch(() => ({}))) as {
          ok?: boolean;
          data?: { status?: string; statusCode?: string };
        };
        if (
          !cancelled &&
          (!res.ok || !json.ok || json.data?.status !== 'PAID' || json.data?.statusCode !== '00')
        ) {
          setDocReceipts(removeDocReceiptForId(selectedDocument.scopedDocumentId));
        }
      } catch {
        // Keep cached receipt if temporarily offline
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [selectedDocument?.scopedDocumentId, docReceipts, isDocUnlocked, subscriptions, activeContext]);

  const unlockedCount = useMemo(() => {
    if (activeRole === 'teacher' && subjectRestriction.restricted) return 0;
    if (hasActiveSubscriptionForRole) return hydratedDocuments.length;
    return hydratedDocuments.filter((d) =>
      isDocUnlocked(d.scopedDocumentId, d.ownerScope, d.tier)
    ).length;
  }, [
    activeRole,
    subjectRestriction.restricted,
    hasActiveSubscriptionForRole,
    hydratedDocuments,
    isDocUnlocked,
  ]);

  const ensureQuickSession = useCallback(
    (targetRole: UserRole) => {
      if (authSession) return authSession;
      const quick = buildQuickWorkspaceSession(targetRole, schoolSettings);
      setAuthSession(quick);
      saveAuthSession(quick);
      return quick;
    },
    [authSession, schoolSettings]
  );

  useEffect(() => {
    if (authSession && authSession.user.userId !== 'MASTER-ADMIN-VIP') {
      saveAuthSession(authSession);
    }
  }, [authSession]);

  useEffect(() => {
    saveWorkspaceState({ role: activeRole, section: workspaceSection });
  }, [activeRole, workspaceSection]);

  const handleSelectRole = (
    role: UserRole,
    initialSection?: 'docs' | 'ppdb' | 'kokurikuler' | 'ekstrakurikuler' | 'surat' | 'siapbos'
  ) => {
    setActiveRole(role);
    setWorkspaceSection(
      initialSection ??
        (role === 'siapbos' ? 'siapbos' : role === 'operator' ? 'surat' : 'docs')
    );
    setActiveCategory('all');
    setSearchQuery('');
    setSelectedTemplateId(null);
    setPendingQueuedAction(null);
    setMobileSidebarOpen(false);
    setPrintNotice(null);
  };

  const handleExitRole = () => {
    setActiveRole(null);
    setWorkspaceSection('docs');
    setSelectedTemplateId(null);
    setPendingQueuedAction(null);
    setMobileSidebarOpen(false);
    setPrintNotice(null);
  };

  const handleLogout = () => {
    setAuthSession(null);
    saveAuthSession(null);
    saveWorkspaceState({ role: null, section: 'docs' });
    setShowAuthPortal(null);
    setPendingTargetRole(null);
    setActiveRole(null);
    setWorkspaceSection('docs');
    setSelectedTemplateId(null);
    setPendingQueuedAction(null);
    setMobileSidebarOpen(false);
    setPrintNotice(null);
    navigatePortal('portal');
  };

  const handleEnterAllDocsVip = () => {
    if (!authSession) {
      setAuthSession({
        user: {
          userId: 'MASTER-ADMIN-VIP',
          namaLengkap: 'Master Admin SIPADU',
          kontak: 'admin@sipadu.my.id',
          primaryRole: 'principal',
          npsn: activeContext.npsn || '00000000',
          createdAt: new Date().toISOString(),
        },
        sessionToken: adminBypassSession?.bypassToken || '',
      });
    }
    setShowAuthPortal(null);
    setSelectedTemplateId(null);
    setWorkspaceSection('docs');
    setActiveRole((prev) => prev ?? 'principal');
    setPrintNotice(
      'Mode VIP Ruang Admin Aktif: Seluruh dokumen cetak, PDF, Word (.docx), dan modul sekolah terbuka bebas bayar.'
    );
    navigatePortal('sipadu');
  };

  const handleEnterSkbVip = (preset?: {
    jabatan?: string;
    jenjang?: string;
    bidangStudi?: string;
    targetSoal?: 80 | 100;
  }) => {
    const existing = loadCpnsParticipantSession();
    const chosenJabatan =
      preset?.jabatan?.trim() || existing?.jabatan || 'Guru Ahli Pertama';
    const matchedCatalog = SKB_KISI_KISI_CATALOG.find(
      (item) => item.namaJabatan.toLowerCase() === chosenJabatan.toLowerCase()
    );
    const chosenJenjang =
      preset?.jenjang?.trim() || matchedCatalog?.jenjang || existing?.jenjang || 'Ahli Pertama';
    const chosenBidangStudi =
      preset?.bidangStudi?.trim() || existing?.bidangStudi || undefined;
    const chosenTargetSoal: 80 | 100 =
      preset?.targetSoal === 80 || preset?.targetSoal === 100
        ? preset.targetSoal
        : existing?.targetSoal === 80
          ? 80
          : 100;

    saveCpnsParticipantSession({
      namaPeserta: existing?.namaPeserta || 'Admin Pratinjau SIPADU',
      email: existing?.email || 'admin-vip@sipadu.my.id',
      whatsapp: existing?.whatsapp || '081200000000',
      jabatan: chosenJabatan,
      jenjang: chosenJenjang,
      bidangStudi: chosenBidangStudi,
      targetSoal: chosenTargetSoal,
      isAdminBypass: true,
    });
    navigatePortal('skb');
  };

  const handleOpenSubscriptionModal = () => {
    if (isAdminVipActive) {
      setPrintNotice(
        'Mode VIP Ruang Admin sedang AKTIF: seluruh dokumen, ekspor Word (.docx), PDF, PPDB, Kokurikuler, dan Ekstrakurikuler terbuka tanpa pembayaran QRIS.'
      );
      return;
    }
    if (activeScopedSub) {
      const activeDetail =
        activeScopedSub.sku === 'BUNDLE_MAPEL_TEACHER'
          ? `Mapel ${activeScopedSub.lockedFieldsSnapshot?.mataPelajaran || activeContext.activeTeacher.mataPelajaran}`
          : `${subscriptionDaysLeft} hari tersisa`;
      setPrintNotice(
        `${TIER_INFO[activeScopedSub.sku].badgeLabel} untuk ${blankOr(activeContext.schoolName, 'Sekolah/Madrasah Anda')} sedang AKTIF (${activeDetail}).`
      );
      return;
    }

    const defaultSku: PaymentSku =
      effectiveRole === 'principal'
        ? 'BUNDLE_KEPSEK'
        : effectiveRole === 'teacher'
          ? 'BUNDLE_MAPEL_TEACHER'
          : 'SCHOOL_ALL_IN_ONE';

    setPaymentModal({
      open: true,
      initialSku: defaultSku,
      ownerScope: effectiveRole,
      documentId: `SUB-${defaultSku}-${schoolKey}`,
      itemTitle: `${TIER_INFO[defaultSku].title} (${blankOr(activeContext.schoolName, term.satuanLabel)})`,
      pendingActionLabel: `Aktivasi ${TIER_INFO[defaultSku].badgeLabel}`,
    });
  };

  const handleBuyNewMapelBundle = () => {
    const mapelName = activeContext.activeTeacher.mataPelajaran || 'Mata Pelajaran Baru';
    setPaymentModal({
      open: true,
      initialSku: 'BUNDLE_MAPEL_TEACHER',
      ownerScope: 'teacher',
      documentId: `SUB-BUNDLE_MAPEL_TEACHER-${schoolKey}-${mapelName}`,
      itemTitle: `${TIER_INFO.BUNDLE_MAPEL_TEACHER.title} (${mapelName})`,
      pendingActionLabel: `Aktivasi Paket 1 Mapel (${mapelName})`,
    });
  };

  const handleRequestUnlockAndExecute = (
    doc: HydratedAdminDocument,
    action: 'print' | 'pdf' | 'docx'
  ) => {
    if (doc.ownerScope === 'teacher' && subjectRestriction.restricted) {
      setPrintNotice(
        subjectRestriction.reason ||
          'Mata pelajaran ini terkunci untuk Tipe Guru Kelas (Wali Kelas).'
      );
      return;
    }

    if (action === 'docx') {
      if (hasDocxAccess) {
        setSelectedTemplateId(doc.id);
        setPendingQueuedAction({ scopedDocumentId: doc.scopedDocumentId, action: 'docx' });
        return;
      }
      setPaymentModal({
        open: true,
        initialSku: 'SCHOOL_ALL_IN_ONE',
        ownerScope: doc.ownerScope,
        documentId: `SUB-SCHOOL_ALL_IN_ONE-${schoolKey}`,
        itemTitle: `Paket Satu Sekolah All-in-One (${blankOr(activeContext.schoolName, term.satuanLabel)})`,
        pendingActionLabel: 'Download Dokumen Word (.docx)',
        queuedAction: {
          scopedDocumentId: doc.scopedDocumentId,
          action: 'docx',
        },
      });
      return;
    }

    if (doc.tier === 'FREE' || isDocUnlocked(doc.scopedDocumentId, doc.ownerScope, doc.tier)) {
      setSelectedTemplateId(doc.id);
      setPendingQueuedAction({ scopedDocumentId: doc.scopedDocumentId, action });
      return;
    }

    const actionLabel =
      action === 'print' ? `Cetak ${paperSize} Otomatis` : `Download PDF ${paperSize} Anti-Edit`;
    setPaymentModal({
      open: true,
      initialSku: doc.tier,
      ownerScope: doc.ownerScope,
      documentId: doc.scopedDocumentId,
      itemTitle: `${doc.code} · ${doc.title}`,
      pendingActionLabel: actionLabel,
      queuedAction: {
        scopedDocumentId: doc.scopedDocumentId,
        action,
      },
    });
  };

  const handlePaymentSuccess = (receipt: VerifiedPaymentReceipt) => {
    if (isSubscriptionSku(receipt.sku)) {
      setSubscriptions((prev) => {
        const next =
          receipt.sku === 'BUNDLE_MAPEL_TEACHER'
            ? [
                ...prev.filter((s) => s.merchantOrderId !== receipt.merchantOrderId),
                receipt,
              ]
            : [...prev.filter((s) => s.sku !== receipt.sku), receipt];
        saveSchoolSubscriptions(next);
        return next;
      });
    } else {
      const idsToUnlock =
        receipt.unlockedDocumentIds && receipt.unlockedDocumentIds.length > 0
          ? receipt.unlockedDocumentIds
          : [receipt.documentId];
      const nextMap = saveDocReceiptsForIds(idsToUnlock, receipt);
      setDocReceipts(nextMap);
    }

    const queued = paymentModal?.queuedAction;
    setPaymentModal(null);

    if (queued) {
      const targetDoc = hydratedDocuments.find(
        (d) => d.scopedDocumentId === queued.scopedDocumentId
      );
      if (targetDoc) {
        setSelectedTemplateId(targetDoc.id);
      }
      setPendingQueuedAction(queued);
    }
  };

  const customerNameForModal =
    activeRole === 'teacher'
      ? teacherRoleInput.namaGuru || authSession?.user.namaLengkap
      : schoolSettings.namaKepalaSekolah || authSession?.user.namaLengkap;

  return (
    <>
      {portalRoute === 'ruang-admin' ? (
        <RuangAdminPage
          session={adminBypassSession}
          onAuthenticated={(nextSession) => setAdminBypassSession(nextSession)}
          onLockSession={() => setAdminBypassSession(null)}
          onEnterCpnsVip={() => navigatePortal('cpns')}
          onEnterSkbVip={handleEnterSkbVip}
          onEnterAllDocsVip={handleEnterAllDocsVip}
          onBackToPortal={() => navigatePortal('portal')}
        />
      ) : portalRoute === 'admin-token' ? (
        <AdminTokenPage onBackToPortal={() => navigatePortal('portal')} />
      ) : portalRoute === 'tka-penguji' ? (
        <TkaExaminerRoomView
          onBackToPortal={() => navigatePortal('portal')}
          onOpenParticipantRoom={(code) => {
            navigatePortal(
              'tka',
              code ? { targetPath: `/tka?ruang=${encodeURIComponent(code)}` } : undefined
            );
          }}
          onNavigatePath={handleNavigateFooterPath}
        />
      ) : portalRoute === 'tka' ? (
        <TkaExamView
          onBackToPortal={() => navigatePortal('portal')}
          onOpenExaminerRoom={() => navigatePortal('tka-penguji')}
          onNavigatePath={handleNavigateFooterPath}
        />
      ) : portalRoute === 'skb' ? (
        <SkbCatSimulatorView
          onBackToPortal={() => navigatePortal('portal')}
          onBackToSkd={() => navigatePortal('cpns')}
          adminBypassToken={adminBypassSession?.bypassToken ?? null}
          isAdminBypass={Boolean(adminBypassSession?.bypassToken)}
          onBackToRuangAdmin={
            adminBypassSession ? () => navigatePortal('ruang-admin') : undefined
          }
        />
      ) : portalRoute === 'cpns' ? (
        <CpnsCatSimulatorView
          onBackToPortal={() => navigatePortal('portal')}
          onOpenTokenValidation={() => setTokenValidationOpen(true)}
          onProceedToSkb={() => {
            navigatePortal('skb');
          }}
          adminBypassToken={adminBypassSession?.bypassToken ?? null}
          onBackToRuangAdmin={
            adminBypassSession ? () => navigatePortal('ruang-admin') : undefined
          }
        />
      ) : portalRoute === 'paket' ? (
        <PackageCatalogView
          isAuthenticated={Boolean(authSession)}
          onGoHome={() => navigatePortal('portal')}
          onSelectOrderPackage={(pkgId) => {
            navigatePortal('checkout', {
              packageId: pkgId,
              targetPath: `/checkout?paket=${encodeURIComponent(pkgId)}`,
            });
          }}
          onSelectSchoolPlan={(plan) => {
            if (plan.paymentAction.kind !== 'qris_modal') return;
            const sku = plan.paymentAction.sku;
            const ownerScope: UserRole =
              sku === 'BUNDLE_KEPSEK'
                ? 'principal'
                : sku === 'TEACHER_YEARLY'
                  ? 'teacher'
                  : 'principal';
            setPaymentModal({
              open: true,
              initialSku: sku,
              ownerScope,
              documentId: `SUB-${sku}-${schoolKey}`,
              itemTitle: `${plan.name} (${blankOr(activeContext.schoolName, term.satuanLabel)})`,
              pendingActionLabel: `Aktivasi ${plan.name}`,
            });
          }}
          onOpenAuth={(mode) => {
            if (authSession) {
              navigatePortal('sipadu');
            } else {
              setShowAuthPortal(mode);
              navigatePortal('sipadu');
            }
          }}
          onNavigatePath={handleNavigateFooterPath}
          onOpenTokenValidation={() => setTokenValidationOpen(true)}
        />
      ) : portalRoute === 'checkout' ? (
        <CheckoutPageView
          initialPackageId={selectedCheckoutPackageId}
          onBackToCatalog={() => navigatePortal('paket')}
          onGoHome={() => navigatePortal('portal')}
          onOrderCreated={(orderCode, invoiceToken) => {
            if (typeof window !== 'undefined') {
              window.sessionStorage.setItem(`sipadu_inv_tok_${orderCode}`, invoiceToken);
            }
            navigatePortal('invoice', {
              orderCode,
              invoiceToken,
              targetPath: `/invoice/${encodeURIComponent(orderCode)}`,
            });
          }}
          onNavigatePath={handleNavigateFooterPath}
          onOpenAuth={(mode) => {
            if (authSession) {
              navigatePortal('sipadu');
            } else {
              setShowAuthPortal(mode);
              navigatePortal('sipadu');
            }
          }}
        />
      ) : portalRoute === 'invoice' ? (
        <InvoicePageView
          orderCode={activeInvoiceOrderCode}
          initialInvoiceToken={activeInvoiceToken}
          onBackToCatalog={() => navigatePortal('paket')}
          onGoHome={() => navigatePortal('portal')}
          onNavigatePath={handleNavigateFooterPath}
        />
      ) : portalRoute === 'privacy' || portalRoute === 'terms' || portalRoute === 'contact' ? (
        <LegalAndContactPage
          pageKind={portalRoute}
          onGoHome={() => navigatePortal('portal')}
          onNavigatePath={handleNavigateFooterPath}
          onOpenAuth={(mode) => {
            if (authSession) {
              navigatePortal('sipadu');
            } else {
              setShowAuthPortal(mode);
              navigatePortal('sipadu');
            }
          }}
        />
      ) : portalRoute === 'portal' ? (
        <PublicLandingPage
          isAuthenticated={Boolean(authSession)}
          onGoHome={() => navigatePortal('portal')}
          onEnterSipadu={() => {
            setPendingTargetRole(null);
            ensureQuickSession('principal');
            navigatePortal('sipadu');
          }}
          onOpenAuth={(mode) => {
            setPendingTargetRole(null);
            if (authSession) {
              navigatePortal('sipadu');
            } else {
              setShowAuthPortal(mode);
              navigatePortal('sipadu');
            }
          }}
          onOpenSiapbos={() => {
            setPendingTargetRole(null);
            ensureQuickSession('siapbos');
            handleSelectRole('siapbos', 'siapbos');
            navigatePortal('sipadu', { targetPath: '/siapbos' });
          }}
          onOpenOperatorSurat={() => {
            setPendingTargetRole(null);
            ensureQuickSession('operator');
            handleSelectRole('operator', 'surat');
            navigatePortal('sipadu', { targetPath: '/operator' });
          }}
          onOpenCpns={() => navigatePortal('cpns')}
          onOpenSkb={() => navigatePortal('skb')}
          onOpenTka={() => navigatePortal('tka')}
          onOpenTkaExaminer={() => navigatePortal('tka-penguji')}
          onOpenCatalog={() => navigatePortal('paket')}
          onNavigatePath={handleNavigateFooterPath}
          onOpenTokenValidation={() => setTokenValidationOpen(true)}
          onOpenCompliance={(tab) => setComplianceTab(tab)}
          onOpenSample={(kind = 'ksp') => setSampleDocKind(kind)}
        />
      ) : !authSession ? (
        <AuthPortalPage
          initialMode={showAuthPortal ?? 'register'}
          initialPrimaryRole={pendingTargetRole?.role ?? 'principal'}
          onBackToHome={() => {
            setShowAuthPortal(null);
            setPendingTargetRole(null);
            navigatePortal('portal');
          }}
          onOpenCompliance={(tab) => setComplianceTab(tab)}
          onQuickAccess={(chosenRole) => {
            const target = pendingTargetRole ?? {
              role: chosenRole,
              section:
                chosenRole === 'siapbos'
                  ? ('siapbos' as const)
                  : chosenRole === 'operator'
                    ? ('surat' as const)
                    : undefined,
            };
            ensureQuickSession(target.role);
            setShowAuthPortal(null);
            if (target.role === 'siapbos' || target.role === 'operator') {
              handleSelectRole(target.role, target.section);
              navigatePortal('sipadu', {
                targetPath: target.role === 'siapbos' ? '/siapbos' : '/operator',
              });
            } else {
              navigatePortal('sipadu');
            }
            setPendingTargetRole(null);
          }}
          onAuthenticated={(payload) => {
            setAuthSession(payload);
            saveAuthSession(payload);
            setShowAuthPortal(null);
            if (pendingTargetRole) {
              handleSelectRole(pendingTargetRole.role, pendingTargetRole.section);
              const targetPath =
                pendingTargetRole.role === 'siapbos'
                  ? '/siapbos'
                  : pendingTargetRole.role === 'operator'
                    ? '/operator'
                    : '/workspace';
              setPendingTargetRole(null);
              navigatePortal('sipadu', { targetPath });
            } else {
              navigatePortal('sipadu');
            }
          }}
        />
      ) : !activeRole ? (
        <RoleSelectionPage
          authUser={authSession.user}
          schoolSettings={schoolSettings}
          teacherCount={masterTeachers.length}
          studentCount={masterStudents.length}
          ppdbCount={ppdbApplicants.length}
          subscriptions={subscriptions}
          onSelectRole={handleSelectRole}
          onBackToPortal={() => navigatePortal('portal')}
          onOpenSubscriptionModal={handleOpenSubscriptionModal}
          onOpenAboutModal={() => setAboutOpen(true)}
          onOpenCompliance={(tab) => setComplianceTab(tab)}
          onLogout={handleLogout}
        />
      ) : (
        <div className="app-root-shell min-h-screen bg-slate-100 text-slate-900 flex flex-col lg:flex-row">
          {/* Mobile Sidebar Backdrop */}
          {mobileSidebarOpen && (
            <div
              className="no-print fixed inset-0 z-40 bg-[#0B192C]/60 lg:hidden"
              onClick={() => setMobileSidebarOpen(false)}
              aria-hidden="true"
            />
          )}

          {/* Left Corporate Navy Sidebar */}
          <aside
            className={`no-print fixed lg:static inset-y-0 left-0 z-50 w-64 bg-[#0B192C] text-slate-100 flex flex-col shrink-0 transition-transform duration-150 lg:translate-x-0 ${
              mobileSidebarOpen ? 'translate-x-0' : '-translate-x-full'
            }`}
          >
            <div className="px-5 py-4 border-b border-white/10 flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => navigatePortal('portal')}
                title="Kembali ke Beranda Portal SIPADU"
                className="flex items-center gap-2.5 min-w-0 text-left hover:opacity-90 transition-opacity"
              >
                <div className="w-8 h-8 rounded-lg bg-[#D4AF37] text-[#0B192C] flex items-center justify-center shrink-0">
                  <School className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <span className="block text-sm font-bold tracking-tight text-white truncate">
                    SIPADU Digital
                  </span>
                  <span className="block text-[10px] text-[#D4AF37] truncate">
                    Kembali ke Portal Utama
                  </span>
                </div>
              </button>
              <button
                type="button"
                onClick={() => setMobileSidebarOpen(false)}
                aria-label="Tutup menu navigasi"
                className="lg:hidden p-1.5 text-slate-300 hover:text-white rounded"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Active Role Summary */}
            <div className="px-5 py-4 border-b border-white/10 space-y-1">
              <div className="flex items-center gap-2 text-xs font-semibold text-amber-300">
                {activeRole === 'principal' ? (
                  <Building2 className="w-3.5 h-3.5 shrink-0" />
                ) : activeRole === 'operator' ? (
                  <Database className="w-3.5 h-3.5 shrink-0" />
                ) : activeRole === 'siapbos' ? (
                  <Landmark className="w-3.5 h-3.5 shrink-0" />
                ) : (
                  <GraduationCap className="w-3.5 h-3.5 shrink-0" />
                )}
                <span>
                  {activeRole === 'principal'
                    ? term.kepalaLabel
                    : activeRole === 'operator'
                      ? `Operator ${term.satuanLabel}`
                      : activeRole === 'siapbos'
                        ? 'SIAPBOS · Bendahara BOSP'
                        : activeContext.teacherType === 'wali_kelas'
                          ? 'Guru Kelas (Wali Kelas)'
                          : 'Guru Bidang Studi'}
                </span>
              </div>
              <p className="text-xs font-semibold text-white truncate">
                {activeRole === 'principal'
                  ? blankOr(schoolSettings.namaKepalaSekolah, authSession.user.namaLengkap)
                  : activeRole === 'operator'
                    ? authSession.user.namaLengkap
                    : activeRole === 'siapbos'
                      ? blankOr(
                          siapbosWorkspace.profile.namaBendahara,
                          authSession.user.namaLengkap
                        )
                      : blankOr(teacherRoleInput.namaGuru, authSession.user.namaLengkap)}
              </p>
              <p className="text-[11px] text-slate-300 truncate">
                {blankOr(activeContext.schoolName, `NPSN ${blankOr(activeContext.npsn, '—')}`)}
              </p>
            </div>

            {/* Navigation */}
            <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
              {(activeRole === 'principal' || activeRole === 'teacher') && (
                <>
                  <p className="px-3 pb-1 text-[11px] font-semibold text-slate-400">
                    Kategori Dokumen
                  </p>
                  {categories.map((cat) => {
                    const count =
                      cat.id === 'all'
                        ? hydratedDocuments.length
                        : hydratedDocuments.filter((d) => d.category === cat.id).length;
                    const isActive =
                      workspaceSection === 'docs' && !selectedDocument && activeCategory === cat.id;

                    return (
                      <button
                        key={cat.id}
                        type="button"
                        onClick={() => {
                          setWorkspaceSection('docs');
                          setActiveCategory(cat.id);
                          setSelectedTemplateId(null);
                          setMobileSidebarOpen(false);
                        }}
                        className={`w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-lg text-xs font-medium transition-colors text-left ${
                          isActive
                            ? 'bg-amber-500 text-[#0F294A] font-bold'
                            : 'text-slate-200 hover:bg-white/10 hover:text-white'
                        }`}
                      >
                        <span className="inline-flex items-center gap-2 min-w-0">
                          <FolderKanban className="w-3.5 h-3.5 shrink-0 opacity-85" />
                          <span className="truncate">{cat.label}</span>
                        </span>
                        <span className="font-mono tabular-nums text-[11px] opacity-85 shrink-0">
                          {count}
                        </span>
                      </button>
                    );
                  })}
                </>
              )}

              {activeRole === 'operator' && (
                <div className="space-y-1">
                  <p className="px-3 pb-1 text-[11px] font-semibold text-slate-400">
                    Tugas Operator Sekolah
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setWorkspaceSection('surat');
                      setSelectedTemplateId(null);
                      setMobileSidebarOpen(false);
                    }}
                    className={`w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-lg text-xs font-medium transition-colors text-left ${
                      workspaceSection === 'surat'
                        ? 'bg-emerald-500 text-[#0F294A] font-bold'
                        : 'text-slate-200 hover:bg-white/10 hover:text-white'
                    }`}
                  >
                    <span className="inline-flex items-center gap-2 min-w-0">
                      <MailCheck className="w-3.5 h-3.5 shrink-0 opacity-85" />
                      <span className="truncate">Surat Masuk &amp; Keluar</span>
                    </span>
                    <span className="font-mono tabular-nums text-[11px] opacity-85 shrink-0">
                      {siapbosWorkspace.suratAgenda.length}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setWorkspaceSection('ppdb');
                      setSelectedTemplateId(null);
                      setMobileSidebarOpen(false);
                    }}
                    className={`w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-lg text-xs font-medium transition-colors text-left ${
                      workspaceSection === 'ppdb'
                        ? 'bg-emerald-500 text-[#0F294A] font-bold'
                        : 'text-slate-200 hover:bg-white/10 hover:text-white'
                    }`}
                  >
                    <span className="inline-flex items-center gap-2 min-w-0">
                      <UserPlus className="w-3.5 h-3.5 shrink-0 opacity-85" />
                      <span className="truncate">PPDB Siswa Baru</span>
                    </span>
                    <span className="font-mono tabular-nums text-[11px] opacity-85 shrink-0">
                      {ppdbApplicants.length}
                    </span>
                  </button>
                </div>
              )}

              {activeRole === 'siapbos' && (
                <div className="space-y-1">
                  <p className="px-3 pb-1 text-[11px] font-semibold text-slate-400">
                    SIAPBOS · Dana BOSP
                  </p>
                  {(
                    [
                      { id: 'ringkasan', label: 'Beranda Kepala Sekolah', icon: LayoutDashboard },
                      { id: 'master', label: '1. Profil & Pegawai', icon: Building2 },
                      {
                        id: 'rkas',
                        label: '2. Anggaran RKAS',
                        icon: FileSpreadsheet,
                        count: siapbosWorkspace.rkasItems.length,
                      },
                      {
                        id: 'transaksi',
                        label: '3. Catat Belanja',
                        icon: Calculator,
                        count: siapbosWorkspace.transactions.length,
                      },
                      { id: 'ledger', label: '4. Buku Kas & Pajak', icon: BookOpen },
                      { id: 'cetak', label: '5. Cetak SPJ (1 Klik)', icon: Printer },
                    ] as Array<{
                      id: SiapbosWorkspaceTab;
                      label: string;
                      icon: typeof Building2;
                      count?: number;
                    }>
                  ).map((item) => {
                    const Icon = item.icon;
                    const active = workspaceSection === 'siapbos' && siapbosTab === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => {
                          setWorkspaceSection('siapbos');
                          setSiapbosTab(item.id);
                          setSelectedTemplateId(null);
                          setMobileSidebarOpen(false);
                        }}
                        className={`w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-lg text-xs font-medium transition-colors text-left ${
                          active
                            ? 'bg-amber-500 text-[#0F294A] font-bold'
                            : 'text-slate-200 hover:bg-white/10 hover:text-white'
                        }`}
                      >
                        <span className="inline-flex items-center gap-2 min-w-0">
                          <Icon className="w-3.5 h-3.5 shrink-0 opacity-85" />
                          <span className="truncate">{item.label}</span>
                        </span>
                        {item.count !== undefined && (
                          <span className="font-mono tabular-nums text-[11px] opacity-85 shrink-0">
                            {item.count}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              )}

              {activeRole === 'principal' && (
                <div className="pt-4 mt-4 border-t border-white/10 space-y-1">
                  <p className="px-3 pb-1 text-[11px] font-semibold text-slate-400">
                    Layanan Kesiswaan
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setWorkspaceSection('ppdb');
                      setSelectedTemplateId(null);
                      setMobileSidebarOpen(false);
                    }}
                    className={`w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-lg text-xs font-medium transition-colors text-left ${
                      workspaceSection === 'ppdb'
                        ? 'bg-emerald-500 text-[#0F294A] font-bold'
                        : 'text-slate-200 hover:bg-white/10 hover:text-white'
                    }`}
                  >
                    <span className="inline-flex items-center gap-2 min-w-0">
                      <UserPlus className="w-3.5 h-3.5 shrink-0 opacity-85" />
                      <span className="truncate">PPDB Siswa Baru</span>
                    </span>
                    <span className="font-mono tabular-nums text-[11px] opacity-85 shrink-0">
                      {ppdbApplicants.length}
                    </span>
                  </button>
                </div>
              )}

              {(activeRole === 'principal' || activeRole === 'teacher') && (
                <div className="pt-4 mt-4 border-t border-white/10 space-y-1">
                  <p className="px-3 pb-1 text-[11px] font-semibold text-slate-400">
                    Modul Lanjutan
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setWorkspaceSection('kokurikuler');
                      setSelectedTemplateId(null);
                      setMobileSidebarOpen(false);
                    }}
                    className={`w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-lg text-xs font-medium transition-colors text-left ${
                      workspaceSection === 'kokurikuler'
                        ? 'bg-amber-500 text-[#0F294A] font-bold'
                        : 'text-slate-200 hover:bg-white/10 hover:text-white'
                    }`}
                  >
                    <span className="inline-flex items-center gap-2 min-w-0">
                      <Compass className="w-3.5 h-3.5 shrink-0 opacity-85" />
                      <span className="truncate">
                        {term.isMadrasah ? 'Kokurikuler (P5RA)' : 'Kokurikuler (P5)'}
                      </span>
                    </span>
                    <span className="font-mono tabular-nums text-[11px] opacity-85 shrink-0">
                      4
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setWorkspaceSection('ekstrakurikuler');
                      setSelectedTemplateId(null);
                      setMobileSidebarOpen(false);
                    }}
                    className={`w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-lg text-xs font-medium transition-colors text-left ${
                      workspaceSection === 'ekstrakurikuler'
                        ? 'bg-amber-500 text-[#0F294A] font-bold'
                        : 'text-slate-200 hover:bg-white/10 hover:text-white'
                    }`}
                  >
                    <span className="inline-flex items-center gap-2 min-w-0">
                      <Award className="w-3.5 h-3.5 shrink-0 opacity-85" />
                      <span className="truncate">Ekstrakurikuler</span>
                    </span>
                    <span className="font-mono tabular-nums text-[11px] opacity-85 shrink-0">
                      6
                    </span>
                  </button>
                </div>
              )}
            </nav>

            {/* Bottom Readiness & Subscription Summary */}
            <div className="p-4 border-t border-white/10 text-xs space-y-2">
              <div className="flex items-center gap-1.5 text-emerald-400 font-semibold">
                <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                <span>
                  {activeScopedSub
                    ? activeScopedSub.sku === 'BUNDLE_MAPEL_TEACHER'
                      ? `${TIER_INFO[activeScopedSub.sku].badgeLabel} Aktif`
                      : `${TIER_INFO[activeScopedSub.sku].badgeLabel} (${subscriptionDaysLeft}h)`
                    : activeRole === 'operator'
                      ? 'Persuratan & PPDB Siap'
                      : activeRole === 'siapbos'
                        ? `${siapbosWorkspace.transactions.length} Transaksi BOSP`
                        : `${hydratedDocuments.length} Dokumen Tersedia`}
                </span>
              </div>
              <p className="text-[11px] text-slate-300">
                TA {blankOr(activeContext.tahunAjaran, '—')} · Semester {activeContext.semester}
              </p>
              <button
                type="button"
                onClick={() => setAboutOpen(true)}
                className="w-full text-left text-[11px] text-slate-300 hover:text-amber-300 pt-1 inline-flex items-center gap-1.5"
              >
                <Info className="w-3 h-3 shrink-0" />
                <span>Tentang Pengembang &amp; Hak Cipta</span>
              </button>
            </div>
          </aside>

          {/* Main Content Shell */}
          <div className="flex-1 min-w-0 flex flex-col">
            {/* Sticky Top Bar with Prominent "← Kembali" & Clickable SIPADU Logo */}
            <header className="no-print sticky top-0 z-30 bg-white/95 backdrop-blur-xs border-b border-slate-200 px-4 sm:px-6 lg:px-8 py-3 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 min-w-0 text-xs sm:text-sm">
                <button
                  type="button"
                  onClick={() => setMobileSidebarOpen(true)}
                  aria-label="Buka menu navigasi"
                  className="lg:hidden p-2 -ml-1.5 text-slate-700 hover:bg-slate-100 rounded-lg shrink-0"
                >
                  <Menu className="w-5 h-5" />
                </button>

                <button
                  type="button"
                  onClick={() => {
                    if (selectedDocument) {
                      setSelectedTemplateId(null);
                      setPendingQueuedAction(null);
                      return;
                    }
                    if (activeRole === 'siapbos') {
                      handleExitRole();
                      return;
                    }
                    if (activeRole === 'operator') {
                      if (workspaceSection !== 'surat') {
                        setWorkspaceSection('surat');
                        return;
                      }
                      handleExitRole();
                      return;
                    }
                    if (workspaceSection !== 'docs') {
                      setWorkspaceSection('docs');
                      return;
                    }
                    handleExitRole();
                  }}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-white bg-[#0B192C] hover:bg-[#162D4D] rounded-lg transition-colors whitespace-nowrap shrink-0"
                >
                  <ArrowLeft className="w-3.5 h-3.5 shrink-0" />
                  <span>Kembali</span>
                </button>

                <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 min-w-0">
                  <button
                    type="button"
                    onClick={() => navigatePortal('portal')}
                    title="Kembali ke Beranda Portal SIPADU"
                    className="font-extrabold text-[#0B192C] hover:underline whitespace-nowrap truncate"
                  >
                    SIPADU
                  </button>
                  <ChevronRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                  <button
                    type="button"
                    onClick={() => setSelectedTemplateId(null)}
                    className={`whitespace-nowrap truncate ${
                      selectedDocument
                        ? 'text-slate-600 hover:text-[#0B192C] font-medium'
                        : 'text-[#0B192C] font-bold'
                    }`}
                  >
                    {activeRole === 'principal'
                      ? 'Kepala Sekolah'
                      : activeRole === 'operator'
                        ? 'Operator Sekolah'
                        : activeRole === 'siapbos'
                          ? 'SIAPBOS (Dana BOSP)'
                          : 'Guru'}
                  </button>
                  {workspaceSection === 'surat' && !selectedDocument && (
                    <>
                      <ChevronRight className="w-3.5 h-3.5 text-slate-400 shrink-0 hidden sm:inline" />
                      <span className="font-bold text-emerald-800 truncate hidden sm:inline">
                        Surat Masuk &amp; Surat Keluar
                      </span>
                    </>
                  )}
                  {workspaceSection === 'siapbos' && !selectedDocument && (
                    <>
                      <ChevronRight className="w-3.5 h-3.5 text-slate-400 shrink-0 hidden sm:inline" />
                      <span className="font-bold text-sky-900 truncate hidden sm:inline">
                        {siapbosTab === 'ringkasan'
                          ? 'Beranda Kepala Sekolah'
                          : siapbosTab === 'master'
                            ? 'Profil Sekolah & Pegawai'
                            : siapbosTab === 'rkas'
                              ? 'Anggaran RKAS & Impor ARKAS'
                              : siapbosTab === 'transaksi'
                                ? 'Catat Belanja & Paket Cepat'
                                : siapbosTab === 'ledger'
                                  ? 'Buku Kas Umum & Pajak'
                                  : 'Cetak SPJ (1 Klik)'}
                      </span>
                    </>
                  )}
                  {workspaceSection === 'ppdb' && !selectedDocument && (
                    <>
                      <ChevronRight className="w-3.5 h-3.5 text-slate-400 shrink-0 hidden sm:inline" />
                      <span className="font-bold text-emerald-800 truncate hidden sm:inline">
                        PPDB Siswa Baru
                      </span>
                    </>
                  )}
                  {workspaceSection === 'kokurikuler' && !selectedDocument && (
                    <>
                      <ChevronRight className="w-3.5 h-3.5 text-slate-400 shrink-0 hidden sm:inline" />
                      <span className="font-bold text-[#0F294A] truncate hidden sm:inline">
                        {term.isMadrasah ? 'Kokurikuler (P5RA)' : 'Kokurikuler (P5)'}
                      </span>
                    </>
                  )}
                  {workspaceSection === 'ekstrakurikuler' && !selectedDocument && (
                    <>
                      <ChevronRight className="w-3.5 h-3.5 text-slate-400 shrink-0 hidden sm:inline" />
                      <span className="font-bold text-[#0F294A] truncate hidden sm:inline">
                        Program Ekstrakurikuler
                      </span>
                    </>
                  )}
                  {selectedDocument && (
                    <>
                      <ChevronRight className="w-3.5 h-3.5 text-slate-400 shrink-0 hidden sm:inline" />
                      <span className="font-bold text-[#0F294A] truncate hidden sm:inline">
                        {selectedDocument.code} · {selectedDocument.title}
                      </span>
                    </>
                  )}
                </nav>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                {isAdminVipActive && (
                  <button
                    type="button"
                    onClick={() => navigatePortal('ruang-admin')}
                    className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-bold text-[#0B192C] bg-[#D4AF37]/20 border border-[#D4AF37] hover:bg-[#D4AF37]/30 rounded-lg transition-colors whitespace-nowrap shrink-0"
                  >
                    <Crown className="w-3.5 h-3.5 text-amber-700 shrink-0" />
                    <span className="hidden sm:inline">Ruang Admin VIP</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={handleOpenSubscriptionModal}
                  className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap shrink-0 ${
                    isAdminVipActive || activeScopedSub
                      ? 'bg-emerald-50 text-emerald-800 border-emerald-200 hover:bg-emerald-100'
                      : 'bg-amber-50 text-[#0F294A] border-amber-300 hover:bg-amber-100'
                  }`}
                >
                  <Crown className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                  <span className="hidden sm:inline">
                    {isAdminVipActive
                      ? 'Akses VIP Bebas Bayar'
                      : activeScopedSub
                        ? `Paket Aktif (${subscriptionDaysLeft}h)`
                        : 'Paket Langganan'}
                  </span>
                  <span className="sm:hidden">{isAdminVipActive ? 'VIP' : 'Paket'}</span>
                </button>

                <button
                  type="button"
                  onClick={handleExitRole}
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 hover:text-[#0F294A] rounded-lg transition-colors whitespace-nowrap shrink-0"
                >
                  <span>Ganti Peran</span>
                </button>

                <button
                  type="button"
                  onClick={handleLogout}
                  aria-label="Keluar dari akun SIPADU"
                  className="inline-flex items-center gap-1 px-2.5 py-2 text-xs font-semibold text-slate-600 hover:text-red-700 hover:bg-red-50 rounded-lg transition-colors whitespace-nowrap shrink-0"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span className="hidden md:inline">Keluar</span>
                </button>
              </div>
            </header>

            {/* Optional Print / Subscription Notice */}
            {printNotice && (
              <div
                role="status"
                className="no-print mx-4 sm:mx-6 lg:mx-8 mt-4 bg-amber-50 border border-amber-300 rounded-lg px-4 py-2.5 flex items-center justify-between gap-3 text-xs text-amber-950"
              >
                <span className="inline-flex items-center gap-2">
                  <Info className="w-4 h-4 text-amber-700 shrink-0" />
                  <span>{printNotice}</span>
                </span>
                <button
                  type="button"
                  onClick={() => setPrintNotice(null)}
                  aria-label="Tutup pemberitahuan"
                  className="p-1 text-amber-800 hover:text-amber-950"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            )}

            {/* Main Viewport */}
            <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto space-y-6">
              {activeRole !== 'siapbos' && (
                <CentralizedInputForm
                  role={activeRole}
                  subscriptions={subscriptions}
                  onBuyNewMapelBundle={handleBuyNewMapelBundle}
                />
              )}

              {activeRole === 'siapbos' ? (
                <SiapBosWorkspace
                  workspace={siapbosWorkspace}
                  cloudSynced={siapbosCloudSynced}
                  activeTab={siapbosTab}
                  onTabChange={setSiapbosTab}
                  onWorkspaceChange={(nextWs, synced) => {
                    setSiapbosWorkspace(nextWs);
                    setSiapbosCloudSynced(synced);
                  }}
                  onOpenSuratAgenda={() => handleSelectRole('operator', 'surat')}
                  onNotice={setPrintNotice}
                  isAdminMode={isAdminVipActive}
                />
              ) : activeRole === 'operator' && workspaceSection === 'surat' ? (
                <OperatorSuratView
                  schoolKey={siapbosWorkspace.schoolKey}
                  suratAgenda={siapbosWorkspace.suratAgenda}
                  kodeSingkatSurat={siapbosWorkspace.profile.kodeSingkatSurat}
                  cloudSynced={siapbosCloudSynced}
                  onAgendaUpdated={(nextAgenda, synced) => {
                    setSiapbosWorkspace((prev) => ({
                      ...prev,
                      suratAgenda: nextAgenda,
                      updatedAt: new Date().toISOString(),
                    }));
                    setSiapbosCloudSynced(synced);
                  }}
                  onOpenSiapbos={() => handleSelectRole('siapbos')}
                  onNotice={setPrintNotice}
                />
              ) : workspaceSection === 'ppdb' &&
                (activeRole === 'principal' || activeRole === 'operator') ? (
                <PpdbModuleView onNotice={setPrintNotice} />
              ) : workspaceSection === 'kokurikuler' &&
                (activeRole === 'principal' || activeRole === 'teacher') ? (
                <KokurikulerWorkspace onNotice={setPrintNotice} />
              ) : workspaceSection === 'ekstrakurikuler' &&
                (activeRole === 'principal' || activeRole === 'teacher') ? (
                <EkstrakurikulerWorkspace onNotice={setPrintNotice} />
              ) : selectedDocument ? (
                <DocumentWorkspaceView
                  documentRecord={selectedDocument}
                  paperSize={paperSize}
                  isUnlocked={isDocUnlocked(
                    selectedDocument.scopedDocumentId,
                    selectedDocument.ownerScope,
                    selectedDocument.tier
                  )}
                  hasActiveSubscription={hasActiveSubscriptionForRole}
                  hasDocxAccess={hasDocxAccess}
                  subjectRestriction={subjectRestriction}
                  pendingQueuedAction={pendingQueuedAction}
                  onChangePaperSize={updatePaperSize}
                  onClearQueuedAction={() => setPendingQueuedAction(null)}
                  onBack={() => {
                    setSelectedTemplateId(null);
                    setPendingQueuedAction(null);
                    setPrintNotice(null);
                  }}
                  onRequestUnlockAndExecute={handleRequestUnlockAndExecute}
                  onOpenSubscriptionModal={handleOpenSubscriptionModal}
                  onPrintNotice={setPrintNotice}
                />
              ) : (
                <>
                  <DashboardSummaryPanel
                    role={activeRole}
                    context={activeContext}
                    ppdbCount={ppdbApplicants.length}
                    suratCount={siapbosWorkspace.suratAgenda.length}
                    siapbosTxCount={siapbosWorkspace.transactions.length}
                    totalRoleDocuments={hydratedDocuments.length}
                    unlockedCount={unlockedCount}
                    subscriptions={subscriptions}
                    onOpenSubscriptionModal={handleOpenSubscriptionModal}
                    onOpenSurat={() => {
                      setWorkspaceSection('surat');
                      setSelectedTemplateId(null);
                    }}
                    onOpenSiapbos={() => handleSelectRole('siapbos')}
                    onOpenKokurikuler={() => {
                      setWorkspaceSection('kokurikuler');
                      setSelectedTemplateId(null);
                    }}
                    onOpenEkstrakurikuler={() => {
                      setWorkspaceSection('ekstrakurikuler');
                      setSelectedTemplateId(null);
                    }}
                  />

                  {activeRole !== 'operator' ? (
                    <DocumentCatalogView
                      role={activeRole}
                      documents={hydratedDocuments}
                      categories={categories}
                      activeCategory={activeCategory}
                      searchQuery={searchQuery}
                      isDocUnlocked={(id) => {
                        const matched = hydratedDocuments.find((d) => d.scopedDocumentId === id);
                        return isDocUnlocked(
                          id,
                          activeRole === 'teacher' ? 'teacher' : 'principal',
                          matched?.tier
                        );
                      }}
                      hasActiveSubscription={hasActiveSubscriptionForRole}
                      subjectRestriction={subjectRestriction}
                      onCategoryChange={setActiveCategory}
                      onSearchChange={setSearchQuery}
                      onOpenPreview={(doc) => {
                        if (activeRole === 'teacher' && subjectRestriction.restricted) {
                          setPrintNotice(
                            subjectRestriction.reason ||
                              'Mata pelajaran ini terkunci untuk Tipe Guru Wali Kelas.'
                          );
                          return;
                        }
                        setPendingQueuedAction(null);
                        setSelectedTemplateId(doc.id);
                      }}
                      onRequestPrint={(doc) => handleRequestUnlockAndExecute(doc, 'print')}
                      onRequestPdf={(doc) => handleRequestUnlockAndExecute(doc, 'pdf')}
                      onOpenSubscriptionModal={handleOpenSubscriptionModal}
                      onOpenPrincipalSample={(tplId) => setPrincipalSampleId(tplId)}
                    />
                  ) : (
                    <PpdbModuleView onNotice={setPrintNotice} />
                  )}
                </>
              )}
            </main>

            <SiteFooter
              variant="light"
              onNavigatePath={handleNavigateFooterPath}
              onOpenTokenValidation={() => setTokenValidationOpen(true)}
              onOpenAbout={() => setAboutOpen(true)}
            />
          </div>
        </div>
      )}

      {/* QRIS Payment Modal */}
      {paymentModal && (
        <QrisPaymentModal
          open={paymentModal.open}
          initialSku={paymentModal.initialSku}
          ownerScope={paymentModal.ownerScope}
          documentId={paymentModal.documentId}
          schoolKey={schoolKey}
          schoolName={activeContext.schoolName}
          activeContext={activeContext}
          itemTitle={paymentModal.itemTitle}
          pendingActionLabel={paymentModal.pendingActionLabel}
          customerName={customerNameForModal}
          customerContact={authSession?.user.kontak}
          onClose={() => setPaymentModal(null)}
          onPaymentSuccess={handlePaymentSuccess}
        />
      )}

      {/* Sample Official Document Preview Modal */}
      <SampleDocumentPreviewModal
        open={sampleDocKind !== null}
        initialSample={sampleDocKind ?? 'ksp'}
        onStartFree={() => {
          setShowAuthPortal('register');
          navigatePortal('sipadu');
        }}
        onGoToPackages={() => navigatePortal('paket')}
        onClose={() => setSampleDocKind(null)}
      />

      {/* Complete 9-Document Administrasi Kepala Sekolah Sample Pack Modal */}
      <PrincipalSamplePackModal
        open={principalSampleId !== null}
        initialTemplateId={principalSampleId}
        onGoToPackages={() => navigatePortal('paket')}
        onClose={() => setPrincipalSampleId(null)}
        onNotice={setPrintNotice}
      />

      {/* Token Validation Modal */}
      <TokenValidationModal
        open={tokenValidationOpen}
        onClose={() => setTokenValidationOpen(false)}
      />

      {/* Compliance Legal, Licensing Schema & Support Modal */}
      <ComplianceInfoModal
        open={complianceTab !== null}
        activeTab={complianceTab ?? 'terms'}
        onChangeTab={(tab) => setComplianceTab(tab)}
        onStartFree={
          !authSession
            ? () => {
                setShowAuthPortal('register');
                navigatePortal('sipadu');
              }
            : undefined
        }
        onClose={() => setComplianceTab(null)}
      />

      {/* Permanent Developer Attribution & Copyright Modal */}
      <AboutModal open={aboutOpen} onClose={() => setAboutOpen(false)} />
    </>
  );
}
