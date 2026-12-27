import {AnimatePresence, motion} from 'framer-motion';
import {useState} from 'react';
import {AdminPanel} from './components/AdminPanel';
import {DesktopSidebar, MobileBottomNav} from './components/BottomNav';
import {CasesView} from './components/CasesView';
import {HomeView} from './components/HomeView';
import {LeadersView} from './components/LeadersView';
import {AdminLockModal, ConnectWalletModal, SettingsModal, WalletModal, type AdminUnlockedPayload} from './components/Modals';
import {ProfileView} from './components/ProfileView';
import {ReferralsView} from './components/ReferralsView';
import {SplashScreen} from './components/SplashScreen';
import {SupportView} from './components/SupportView';
import {TopBar} from './components/TopBar';
import {CrashGame} from './components/games/CrashGame';
import {MineSlotGame} from './components/games/MineSlotGame';
import {PickaxeGame} from './components/games/PickaxeGame';
import {ChanceGame, PvpWheelGame, UfcGame} from './components/games/QuickGames';
import {UpgraderGame} from './components/games/UpgraderGame';
import {ROLE_META} from './data/catalog';
import {useGameStore} from './store/useGameStore';
import type {GameId, MainTab, PermissionKey, StaffRole} from './types/app';

const GAME_NAMES: Record<GameId, string> = {
  crash: 'Ракетка (Crash)',
  mineslot: 'MineSlot',
  pickaxe: 'Кирка',
  upgrader: 'Апгрейдер',
  ufc: 'UFC',
  pvp: 'PVP',
  cups: 'Розыгрыши',
  chance: 'Дорога подарков',
  slots: 'Мины',
};

export default function App() {
  const store = useGameStore();
  const {state} = store;

  // Server-issued admin session kept strictly in React memory (never persisted to localStorage)
  const [adminSession, setAdminSession] = useState<{
    token: string;
    role: 'owner' | 'engineer' | 'admin' | 'moderator' | 'support';
    handle: string;
    name: string;
  } | null>(null);
  const [ownerPreviewRole, setOwnerPreviewRole] = useState<StaffRole>('owner');
  const adminToken = adminSession?.token || null;
  const adminUnlocked = Boolean(adminSession);
  const verifiedRole: StaffRole = adminSession?.role || 'player';
  const effectiveAdminRole: StaffRole = verifiedRole === 'owner' ? ownerPreviewRole : verifiedRole;

  const [showSplash, setShowSplash] = useState(true);
  const [activeTab, setActiveTab] = useState<MainTab>('home');
  const [activeGame, setActiveGame] = useState<GameId | null>(null);
  const [selectedCaseId, setSelectedCaseId] = useState<string | null>(null);
  const [showReferrals, setShowReferrals] = useState(false);
  const [prelinkedTxId, setPrelinkedTxId] = useState<string | null>(null);
  const [modal, setModal] = useState<'wallet' | 'connect' | 'settings' | 'adminLock' | null>(null);

  const unreadSupport = state.tickets
    .filter((t) => t.userHandle === state.userHandle)
    .reduce((acc, t) => acc + t.unreadByUser, 0);
  const unreadAdminTickets = state.tickets.reduce((acc, t) => acc + t.unreadByAgent, 0);

  const navigateTab = (tab: MainTab) => {
    if (tab === 'admin' && !adminUnlocked) {
      setModal('adminLock');
      return;
    }
    setActiveTab(tab);
    setActiveGame(null);
    setSelectedCaseId(null);
    setShowReferrals(false);
    window.scrollTo({top: 0, behavior: 'smooth'});
  };

  const openGame = (game: GameId) => {
    if (game === 'cups') return;
    if (state.disabledGames.includes(game)) {
      store.showToast('Игра временно на техработах', 'red');
      return;
    }
    setActiveTab('home');
    setActiveGame(game);
    window.scrollTo({top: 0, behavior: 'smooth'});
  };

  const openCaseFromHome = (caseId: string) => {
    if (state.disabledCases.includes(caseId)) {
      store.showToast('Кейс временно на техработах', 'red');
      return;
    }
    setActiveTab('cases');
    setActiveGame(null);
    setSelectedCaseId(caseId);
    window.scrollTo({top: 0, behavior: 'smooth'});
  };

  const openSupportWithTx = (txId: string) => {
    setPrelinkedTxId(txId);
    setShowReferrals(false);
    setActiveGame(null);
    setSelectedCaseId(null);
    setActiveTab('support');
  };

  const handleOpenAdminLock = () => {
    if (adminUnlocked) {
      navigateTab('admin');
    } else {
      setModal('adminLock');
    }
  };

  const handleAdminUnlocked = (payload: AdminUnlockedPayload) => {
    setAdminSession({
      token: payload.token,
      role: payload.role,
      handle: payload.handle,
      name: payload.name,
    });
    setOwnerPreviewRole(payload.role);
    if (payload.rolePermissions) {
      store.syncRolePermissions(
        payload.rolePermissions as Record<'engineer' | 'admin' | 'moderator' | 'support', PermissionKey[]>
      );
    }
    store.setActiveRoleOverride(payload.role);
    setModal(null);
    setActiveTab('admin');
    setActiveGame(null);
    setSelectedCaseId(null);
    setShowReferrals(false);
    store.showToast(
      `Вход выполнен: ${ROLE_META[payload.role].label}`,
      payload.role === 'owner' ? 'gold' : 'emerald'
    );
  };

  const handleLockAdmin = () => {
    if (adminToken) {
      fetch('/api/admin/logout', {
        method: 'POST',
        headers: {Authorization: `Bearer ${adminToken}`},
      }).catch(() => {});
    }
    setAdminSession(null);
    setOwnerPreviewRole('owner');
    store.setActiveRoleOverride('player');
    setActiveTab('home');
    store.showToast('Панель управления заблокирована', 'gold');
  };

  let backLabel: string | undefined;
  let onBack: (() => void) | undefined;

  if (activeTab === 'home' && activeGame) {
    backLabel = GAME_NAMES[activeGame];
    onBack = () => setActiveGame(null);
  } else if (activeTab === 'cases' && selectedCaseId) {
    backLabel = 'Кейсы';
    onBack = () => setSelectedCaseId(null);
  } else if (activeTab === 'profile' && showReferrals) {
    backLabel = 'Профиль';
    onBack = () => setShowReferrals(false);
  } else if (activeTab === 'admin') {
    backLabel = 'Главная';
    onBack = () => navigateTab('home');
  }

  const pageKey = `${activeTab}-${activeGame ?? 'list'}-${selectedCaseId ?? 'grid'}-${showReferrals ? 'ref' : 'main'}`;

  return (
    <div className="min-h-screen vs-ambient-top text-[#f2f7f5] flex">
      <AnimatePresence>
        {showSplash && <SplashScreen onDone={() => setShowSplash(false)} />}
      </AnimatePresence>

      <DesktopSidebar
        activeTab={activeTab}
        unreadSupport={unreadSupport}
        unreadAdminTickets={unreadAdminTickets}
        canAccessAdmin={adminUnlocked}
        activeRole={verifiedRole}
        onSelect={navigateTab}
      />

      <div className="flex-1 flex flex-col min-w-0">
        <TopBar
          balance={state.balance}
          walletConnected={state.walletConnected}
          garlandEnabled={state.garlandEnabled}
          adminUnlocked={adminUnlocked}
          unreadSupport={unreadSupport}
          backLabel={backLabel}
          onBack={onBack}
          onOpenSettings={() => setModal('settings')}
          onOpenSupport={() => navigateTab('support')}
          onOpenAdminLock={handleOpenAdminLock}
          onOpenConnect={() => setModal('connect')}
          onOpenWallet={() => setModal('wallet')}
          onOpenProfile={() => navigateTab('profile')}
        />

        <main className="flex-1 w-full max-w-6xl mx-auto px-3.5 sm:px-6 pt-4 pb-28 lg:pb-10">
          <AnimatePresence mode="wait">
            <motion.div
              key={pageKey}
              initial={{opacity: 0, y: 12}}
              animate={{opacity: 1, y: 0}}
              exit={{opacity: 0, y: -8}}
              transition={{duration: 0.2, ease: [0.16, 1, 0.3, 1]}}
            >
              {activeTab === 'home' && (
                <>
                  {activeGame === null && (
                    <HomeView
                      banners={state.banners}
                      disabledGames={state.disabledGames}
                      giveaways={state.giveaways}
                      joinedGiveawayIds={state.joinedGiveawayIds}
                      xp={state.xp}
                      streakDays={state.streakDays}
                      lastStreakClaimDate={state.lastStreakClaimDate}
                      claimedCalendarDays={state.claimedCalendarDays}
                      bestWin={state.bestWin}
                      winsCount={state.winsCount}
                      totalTurnover={state.totalTurnover}
                      daysWithUs={state.daysWithUs}
                      onOpenGame={openGame}
                      onNavigateTab={navigateTab}
                      onClaimStreak={store.claimStreakBonus}
                      onClaimCalendarDay={store.claimCalendarDay}
                      onOpenCase={openCaseFromHome}
                      onJoinGiveaway={store.joinGiveaway}
                      onCreateGiveaway={store.createGiveaway}
                    />
                  )}
                  {activeGame === 'crash' && (
                    <CrashGame
                      balance={state.balance}
                      soundEnabled={state.soundEnabled}
                      userName={state.userName}
                      rtpPct={store.rtpConfig.crash}
                      spendStars={store.spendStars}
                      creditWin={store.creditWin}
                      showToast={store.showToast}
                    />
                  )}
                  {activeGame === 'mineslot' && (
                    <MineSlotGame
                      mode="mineslot"
                      balance={state.balance}
                      soundEnabled={state.soundEnabled}
                      rtpPct={store.rtpConfig.mineslot}
                      spendStars={store.spendStars}
                      creditWin={store.creditWin}
                      showToast={store.showToast}
                    />
                  )}
                  {activeGame === 'pickaxe' && (
                    <PickaxeGame
                      balance={state.balance}
                      soundEnabled={state.soundEnabled}
                      spendStars={store.spendStars}
                      creditWin={store.creditWin}
                      showToast={store.showToast}
                    />
                  )}
                  {activeGame === 'upgrader' && (
                    <UpgraderGame
                      balance={state.balance}
                      inventory={state.inventory}
                      soundEnabled={state.soundEnabled}
                      rtpPct={store.rtpConfig.upgrader}
                      giftPrices={store.giftPrices}
                      spendStars={store.spendStars}
                      consumeGiftForUpgrade={store.consumeGiftForUpgrade}
                      addGiftToInventory={store.addGiftToInventory}
                      showToast={store.showToast}
                    />
                  )}
                  {activeGame === 'ufc' && (
                    <UfcGame
                      balance={state.balance}
                      soundEnabled={state.soundEnabled}
                      spendStars={store.spendStars}
                      creditWin={store.creditWin}
                      showToast={store.showToast}
                    />
                  )}
                  {activeGame === 'pvp' && (
                    <PvpWheelGame
                      balance={state.balance}
                      soundEnabled={state.soundEnabled}
                      userName={state.userName}
                      userHandle={state.userHandle}
                      tgUserId={state.tgUserId}
                      spendStars={store.spendStars}
                      creditWin={store.creditWin}
                      showToast={store.showToast}
                    />
                  )}
                  {activeGame === 'chance' && (
                    <ChanceGame
                      balance={state.balance}
                      soundEnabled={state.soundEnabled}
                      rtpPct={store.rtpConfig.chance}
                      spendStars={store.spendStars}
                      creditWin={store.creditWin}
                      showToast={store.showToast}
                    />
                  )}
                  {activeGame === 'slots' && (
                    <MineSlotGame
                      mode="mines"
                      balance={state.balance}
                      soundEnabled={state.soundEnabled}
                      rtpPct={store.rtpConfig.mineslot}
                      spendStars={store.spendStars}
                      creditWin={store.creditWin}
                      showToast={store.showToast}
                    />
                  )}
                </>
              )}

              {activeTab === 'cases' && (
                <CasesView
                  balance={state.balance}
                  disabledCases={state.disabledCases}
                  lastDailyCaseAt={state.lastDailyCaseAt}
                  soundEnabled={state.soundEnabled}
                  selectedCaseId={selectedCaseId}
                  onSelectCase={setSelectedCaseId}
                  spendStars={store.spendStars}
                  creditWin={store.creditWin}
                  addGiftToInventory={store.addGiftToInventory}
                  markDailyCaseOpened={store.markDailyCaseOpened}
                  rollGiftFromCase={store.rollGiftFromCase}
                  showToast={store.showToast}
                />
              )}

              {activeTab === 'leaders' && (
                <LeadersView
                  players={state.players}
                  userHandle={state.userHandle}
                  onPlayNow={() => navigateTab('home')}
                />
              )}

              {activeTab === 'support' && (
                <SupportView
                  tickets={state.tickets}
                  userHandle={state.userHandle}
                  transactions={state.transactions}
                  prelinkedTxId={prelinkedTxId}
                  onClearPrelinkedTx={() => setPrelinkedTxId(null)}
                  onCreateTicket={store.createSupportTicket}
                  onSendMessage={store.sendTicketMessage}
                  onMarkRead={store.markTicketRead}
                  onRefresh={store.refreshUserTickets}
                />
              )}

              {activeTab === 'profile' &&
                (showReferrals ? (
                  <ReferralsView
                    refCodes={state.refCodes}
                    totalReferrals={state.totalReferrals}
                    totalRefEarned={state.totalRefEarned}
                    onCreateCode={store.createRefCode}
                    onSimulateInvite={store.simulateReferralInvite}
                    showToast={store.showToast}
                  />
                ) : (
                  <ProfileView
                    userName={state.userName}
                    userHandle={state.userHandle}
                    isTelegramApp={state.isTelegramApp}
                    tgUserId={state.tgUserId}
                    tgPhotoUrl={state.tgPhotoUrl}
                    activeRole={state.activeRoleOverride}
                    balance={state.balance}
                    xp={state.xp}
                    totalTurnover={state.totalTurnover}
                    rakeback={state.rakeback}
                    bestWin={state.bestWin}
                    winsCount={state.winsCount}
                    daysWithUs={state.daysWithUs}
                    totalReferrals={state.totalReferrals}
                    totalRefEarned={state.totalRefEarned}
                    totalActions={state.totalActions}
                    depositsCount={state.depositsCount}
                    spentCount={state.spentCount}
                    withdrawalsCount={state.withdrawalsCount}
                    inventory={state.inventory}
                    transactions={state.transactions}
                    withdrawals={state.withdrawals}
                    giveaways={state.giveaways}
                    nftRefCheck={state.nftRefCheck}
                    onClaimRakeback={store.claimRakeback}
                    onRedeemVoucher={store.redeemVoucher}
                    onSellGift={store.sellGift}
                    onToggleLock={store.toggleGiftLock}
                    onOpenReferrals={() => setShowReferrals(true)}
                    onOpenCases={() => navigateTab('cases')}
                    onRequestWithdraw={store.requestWithdraw}
                    onRequestNftWithdraw={store.requestNftGiftWithdraw}
                    onCreateGiveaway={store.createGiveaway}
                    onOpenSupportWithTx={openSupportWithTx}
                    showToast={store.showToast}
                  />
                ))}

              {activeTab === 'admin' && adminSession && (
                <AdminPanel
                  adminToken={adminSession.token}
                  verifiedRole={adminSession.role}
                  staffHandle={adminSession.handle}
                  staffName={adminSession.name}
                  activeRole={effectiveAdminRole}
                  isTelegramApp={state.isTelegramApp}
                  players={state.players}
                  tickets={state.tickets}
                  withdrawals={state.withdrawals}
                  banners={state.banners}
                  vouchers={state.vouchers}
                  giveaways={state.giveaways}
                  transactions={state.transactions}
                  gameStats={state.gameStats}
                  auditLogs={state.auditLogs}
                  disabledGames={state.disabledGames}
                  disabledCases={state.disabledCases}
                  rolePermissions={state.rolePermissions}
                  rtpConfig={store.rtpConfig}
                  giftPrices={store.giftPrices}
                  onSyncRtpConfig={store.syncServerRtpConfig}
                  onSyncGiftPrices={store.syncServerGiftPrices}
                  onSyncPlayers={store.syncServerPlayers}
                  onSyncTickets={store.syncServerTickets}
                  onSyncVouchers={store.syncServerVouchers}
                  onSyncWithdrawals={store.syncServerWithdrawals}
                  onSyncGiveaways={store.syncServerGiveaways}
                  hasPermission={(perm: PermissionKey) => {
                    if (effectiveAdminRole === 'owner') return true;
                    if (effectiveAdminRole === 'player') return false;
                    return (
                      state.rolePermissions[effectiveAdminRole] ||
                      ROLE_META[effectiveAdminRole].defaultPerms
                    ).includes(perm);
                  }}
                  onChangeActiveRole={(nextRole) => {
                    if (verifiedRole !== 'owner') return;
                    setOwnerPreviewRole(nextRole);
                  }}
                  onLockAdmin={handleLockAdmin}
                  onToggleGame={store.toggleGameEnabled}
                  onToggleCase={store.toggleCaseEnabled}
                  onToggleRolePermission={store.toggleRolePermission}
                  onAdjustBalance={store.adjustPlayerBalance}
                  onToggleBan={store.togglePlayerBan}
                  onToggleFreeze={store.toggleWithdrawFreeze}
                  onAssignRole={store.assignPlayerRole}
                  onUpdateNote={store.updatePlayerNote}
                  onResetTurnover={store.resetPlayerTurnover}
                  onAddPlayer={store.addPlayerOrStaff}
                  onRemovePlayer={store.removePlayer}
                  onSendTicketMessage={store.sendTicketMessage}
                  onSetTicketStatus={store.setTicketStatus}
                  onGrantBonus={store.grantSupportBonus}
                  onMarkTicketRead={store.markTicketRead}
                  onApproveWithdrawal={store.approveWithdrawal}
                  onRejectWithdrawal={store.rejectWithdrawal}
                  onCreateBanner={store.createBanner}
                  onToggleBanner={store.toggleBanner}
                  onDeleteBanner={store.deleteBanner}
                  onCreateVoucher={store.createVoucher}
                  onToggleVoucher={store.toggleVoucher}
                  onDeleteVoucher={store.deleteVoucher}
                  onSetPlayerNftVerification={store.setPlayerNftVerification}
                />
              )}
            </motion.div>
          </AnimatePresence>
        </main>
      </div>

      <MobileBottomNav
        activeTab={activeTab}
        unreadSupport={unreadSupport}
        unreadAdminTickets={unreadAdminTickets}
        canAccessAdmin={adminUnlocked}
        activeRole={verifiedRole}
        onSelect={navigateTab}
      />

      <AnimatePresence>
        {store.toast && (
          <motion.div
            key={store.toast.id}
            initial={{opacity: 0, y: -24, scale: 0.94}}
            animate={{opacity: 1, y: 0, scale: 1}}
            exit={{opacity: 0, y: -18, scale: 0.95}}
            transition={{type: 'spring', stiffness: 420, damping: 30}}
            className={`fixed top-18 left-1/2 -translate-x-1/2 z-50 px-4 py-2.5 rounded-full text-xs sm:text-sm font-bold shadow-2xl border backdrop-blur-md whitespace-nowrap ${
              store.toast.tone === 'red'
                ? 'bg-[#2a1215]/95 border-red-400/40 text-red-200'
                : store.toast.tone === 'gold'
                ? 'bg-[#2a200e]/95 border-amber-400/40 text-amber-200'
                : 'bg-[#0b271e]/95 border-[#19f0a4]/40 text-[#a7f3d0]'
            }`}
            role="status"
          >
            {store.toast.text}
          </motion.div>
        )}
      </AnimatePresence>

      {modal === 'wallet' && (
        <WalletModal
          balance={state.balance}
          userHandle={state.userHandle}
          isTelegramApp={state.isTelegramApp}
          walletConnected={state.walletConnected}
          onTelegramStarsInvoice={store.createTelegramStarsInvoice}
          onVerifyTonDeposit={store.verifyTonDeposit}
          onClose={() => setModal(null)}
        />
      )}
      {modal === 'connect' && (
        <ConnectWalletModal
          connected={state.walletConnected}
          address={state.walletAddress}
          onConnect={store.connectWallet}
          onDisconnect={store.disconnectWallet}
          onClose={() => setModal(null)}
        />
      )}
      {modal === 'settings' && (
        <SettingsModal
          soundEnabled={state.soundEnabled}
          garlandEnabled={state.garlandEnabled}
          adminUnlocked={adminUnlocked}
          onToggleSound={store.toggleSound}
          onToggleGarland={store.toggleGarland}
          onOpenSupport={() => navigateTab('support')}
          onOpenAdmin={() => navigateTab('admin')}
          onClose={() => setModal(null)}
        />
      )}
      {modal === 'adminLock' && (
        <AdminLockModal
          onUnlocked={handleAdminUnlocked}
          onClose={() => setModal(null)}
        />
      )}
    </div>
  );
}
