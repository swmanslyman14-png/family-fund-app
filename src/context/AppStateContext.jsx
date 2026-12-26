import React, { createContext, useContext, useMemo, useState } from 'react';
import { createInitialData } from '../data/mockData';
import { DEFAULT_USER_PERMISSIONS, hasCapability } from '../data/permissions';

const AppStateContext = createContext(null);

export function AppStateProvider({ children }) {
  const [data, setData] = useState(() => createInitialData());
  const [currentUserId, setCurrentUserId] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [simulatedError, setSimulatedError] = useState(false);

  const currentUser = useMemo(
    () => data.users.find((u) => u.id === currentUserId) || null,
    [data.users, currentUserId]
  );

  const can = (capability) => hasCapability(currentUser, capability);

  const triggerSimulatedLoading = (ms = 450) => {
    setIsLoading(true);
    setTimeout(() => setIsLoading(false), ms);
  };

  /** FR-01: Login with email & password (or any non-empty demo account password). */
  const loginWithCredentials = (email, password) => {
    const cleanEmail = email.trim().toLowerCase();
    const user = data.users.find((u) => u.email.toLowerCase() === cleanEmail);
    if (!user || !password || password.length < 3) {
      return { ok: false, errorKey: 'login.invalidCredentials' };
    }
    setCurrentUserId(user.id);
    return { ok: true, user };
  };

  /** Demo Role Switcher: immediately logs in as the account representing the chosen role. */
  const switchDemoRole = (role) => {
    const target = data.users.find((u) => u.role === role);
    if (target) setCurrentUserId(target.id);
  };

  const logout = () => setCurrentUserId(null);

  /** FR-02 + DR-01: Add or edit family member with unique National ID validation. */
  const saveMember = (payload, existingId = null) => {
    const duplicate = data.members.find(
      (m) => m.nationalId === payload.nationalId.trim() && m.id !== existingId
    );
    if (duplicate) {
      return { ok: false, errorKey: 'members.validationDuplicateId' };
    }
    setData((prev) => {
      if (existingId) {
        return {
          ...prev,
          members: prev.members.map((m) => (m.id === existingId ? { ...m, ...payload } : m)),
        };
      }
      const newMember = {
        ...payload,
        id: `m_${Date.now()}`,
        generation: Number(payload.generation) || 3,
        dependentsChildren: Number(payload.dependentsChildren) || 0,
        dependentsStudents: Number(payload.dependentsStudents) || 0,
      };
      return { ...prev, members: [...prev.members, newMember] };
    });
    return { ok: true };
  };

  /** FR-04 + DR-04: Update exemption status & reason. */
  const updateExemption = (memberId, isExempt, reasonAr, reasonEn) => {
    setData((prev) => ({
      ...prev,
      members: prev.members.map((m) =>
        m.id === memberId
          ? {
              ...m,
              isExempt,
              exemptionReasonAr: isExempt ? reasonAr : '',
              exemptionReasonEn: isExempt ? reasonEn : '',
            }
          : m
      ),
    }));
  };

  /** FR-03: Add kinship link. */
  const addKinship = (memberId, relatedMemberId, type) => {
    if (!memberId || !relatedMemberId || memberId === relatedMemberId) return false;
    setData((prev) => {
      const exists = prev.kinships.some(
        (k) =>
          (k.memberId === memberId && k.relatedMemberId === relatedMemberId && k.type === type) ||
          (k.memberId === relatedMemberId && k.relatedMemberId === memberId && k.type === type)
      );
      if (exists) return prev;
      return {
        ...prev,
        kinships: [...prev.kinships, { id: `k_${Date.now()}`, memberId, relatedMemberId, type }],
      };
    });
    return true;
  };

  /** Closest relatives suggestion helper for FR-08. */
  const getSuggestedRelatives = (payerMemberId) => {
    if (!payerMemberId) return [];
    const directIds = new Set();
    data.kinships.forEach((k) => {
      if (k.memberId === payerMemberId) directIds.add(k.relatedMemberId);
      if (k.relatedMemberId === payerMemberId) directIds.add(k.memberId);
    });
    return data.members
      .filter((m) => m.id !== payerMemberId && !m.isExempt && directIds.has(m.id))
      .slice(0, 5);
  };

  /** FR-06 + DR-02 + DR-04: Create project & distribute contributions (excluding exempt members). */
  const createProject = ({
    fundId,
    titleAr,
    titleEn,
    descriptionAr,
    descriptionEn,
    budget,
    targetCategoryAr,
    targetCategoryEn,
    dueDate,
    allocations, // [{ memberId, amount }]
  }) => {
    const projectId = `p_${Date.now()}`;
    const validAllocations = allocations.filter((a) => {
      const member = data.members.find((m) => m.id === a.memberId);
      return member && !member.isExempt && Number(a.amount) > 0;
    });
    const newProject = {
      id: projectId,
      fundId,
      titleAr,
      titleEn: titleEn || titleAr,
      descriptionAr,
      descriptionEn: descriptionEn || descriptionAr,
      budget: Number(budget),
      targetCategoryAr,
      targetCategoryEn: targetCategoryEn || targetCategoryAr,
      status: 'active',
      createdAt: new Date().toISOString().slice(0, 10),
    };
    const newContribs = validAllocations.map((a, idx) => ({
      id: `c_${Date.now()}_${idx}`,
      projectId,
      memberId: a.memberId,
      requiredAmount: Number(a.amount),
      paidAmount: 0,
      dueDate,
    }));
    const newNotifs = validAllocations.map((a, idx) => ({
      id: `n_${Date.now()}_${idx}`,
      recipientMemberId: a.memberId,
      type: 'due_reminder',
      messageAr: `تم تحديد مساهمتك (${a.amount} د.أ) في مشروع "${titleAr}" قبل ${dueDate}.`,
      messageEn: `Your contribution (${a.amount} JOD) has been assigned for "${titleEn || titleAr}" due ${dueDate}.`,
      createdAt: new Date().toISOString(),
      isRead: false,
    }));
    setData((prev) => ({
      ...prev,
      projects: [newProject, ...prev.projects],
      contributions: [...prev.contributions, ...newContribs],
      notifications: [...newNotifs, ...prev.notifications],
    }));
    return projectId;
  };

  /** FR-07 + FR-08 + DR-03 + NFR-07: Record Traditional or Proxy Payment with exact sum validation. */
  const recordPayment = ({ projectId, payerMemberId, mode, totalAmount, allocations }) => {
    const cleanTotal = Number(Number(totalAmount).toFixed(2));
    const sumAlloc = Number(
      allocations.reduce((acc, a) => acc + Number(a.amount || 0), 0).toFixed(2)
    );
    if (cleanTotal <= 0) return { ok: false, errorKey: 'payments.amountError' };
    if (allocations.length === 0) return { ok: false, errorKey: 'payments.selectMembersError' };
    if (Math.abs(cleanTotal - sumAlloc) > 0.001) {
      return { ok: false, errorKey: 'payments.mismatchError' };
    }

    const receiptNumber = `REC-2026-${data.nextReceiptSeq}`;
    const nowIso = new Date().toISOString();
    const project = data.projects.find((p) => p.id === projectId);
    const payer = data.members.find((m) => m.id === payerMemberId);

    const newReceipt = {
      id: `r_${Date.now()}`,
      receiptNumber,
      date: nowIso,
      projectId,
      payerMemberId,
      recordedByUserId: currentUser?.id || 'u3',
      mode,
      totalAmount: cleanTotal,
      allocations: allocations.map((a) => ({ memberId: a.memberId, amount: Number(a.amount) })),
    };

    setData((prev) => {
      const updatedContribs = [...prev.contributions];
      allocations.forEach((alloc) => {
        const idx = updatedContribs.findIndex(
          (c) => c.projectId === projectId && c.memberId === alloc.memberId
        );
        if (idx >= 0) {
          updatedContribs[idx] = {
            ...updatedContribs[idx],
            paidAmount: Number((updatedContribs[idx].paidAmount + Number(alloc.amount)).toFixed(2)),
          };
        } else {
          updatedContribs.push({
            id: `c_${Date.now()}_${alloc.memberId}`,
            projectId,
            memberId: alloc.memberId,
            requiredAmount: Number(alloc.amount),
            paidAmount: Number(alloc.amount),
            dueDate: nowIso.slice(0, 10),
          });
        }
      });

      // Increment parent fund balance
      const targetFundId = project?.fundId || 'f1';
      const updatedFunds = prev.funds.map((f) =>
        f.id === targetFundId ? { ...f, balance: Number((f.balance + cleanTotal).toFixed(2)) } : f
      );

      // Push FR-17 notifications for proxy payments (or receipts)
      const proxyNotifs =
        mode === 'proxy'
          ? allocations
              .filter((a) => a.memberId !== payerMemberId)
              .map((a, idx) => ({
                id: `np_${Date.now()}_${idx}`,
                recipientMemberId: a.memberId,
                type: 'proxy_payment',
                messageAr: `قام ${payer?.fullNameAr || ''} بسداد ${a.amount} د.أ نيابة عنك لمشروع ${project?.titleAr || ''} (سند #${receiptNumber}).`,
                messageEn: `${payer?.fullNameEn || ''} paid ${a.amount} JOD on your behalf for ${project?.titleEn || ''} (Receipt #${receiptNumber}).`,
                createdAt: nowIso,
                isRead: false,
              }))
          : [];

      return {
        ...prev,
        receipts: [newReceipt, ...prev.receipts],
        contributions: updatedContribs,
        funds: updatedFunds,
        notifications: [...proxyNotifs, ...prev.notifications],
        nextReceiptSeq: prev.nextReceiptSeq + 1,
      };
    });

    return { ok: true, receiptNumber, receipt: newReceipt };
  };

  /** FR-09: Record Expense */
  const recordExpense = ({ fundId, projectId, category, amount, reasonAr, reasonEn, date }) => {
    const val = Number(amount);
    if (val <= 0) return { ok: false, errorKey: 'finance.invalidAmount' };
    setData((prev) => ({
      ...prev,
      expenses: [
        {
          id: `e_${Date.now()}`,
          fundId,
          projectId: projectId || null,
          category,
          amount: val,
          reasonAr,
          reasonEn: reasonEn || reasonAr,
          date,
          recordedByUserId: currentUser?.id || 'u2',
        },
        ...prev.expenses,
      ],
      funds: prev.funds.map((f) =>
        f.id === fundId ? { ...f, balance: Number((f.balance - val).toFixed(2)) } : f
      ),
    }));
    return { ok: true };
  };

  /** FR-10: Record Donation */
  const recordDonation = ({ fundId, donorNameAr, donorNameEn, amount, date, notesAr, notesEn }) => {
    const val = Number(amount);
    if (val <= 0) return { ok: false, errorKey: 'finance.invalidAmount' };
    setData((prev) => ({
      ...prev,
      donations: [
        {
          id: `d_${Date.now()}`,
          fundId,
          donorNameAr,
          donorNameEn: donorNameEn || donorNameAr,
          amount: val,
          date,
          notesAr,
          notesEn: notesEn || notesAr,
          recordedByUserId: currentUser?.id || 'u2',
        },
        ...prev.donations,
      ],
      funds: prev.funds.map((f) =>
        f.id === fundId ? { ...f, balance: Number((f.balance + val).toFixed(2)) } : f
      ),
    }));
    return { ok: true };
  };

  /** FR-11: Record Loan & Repayment */
  const createLoan = ({ fundId, borrowerMemberId, principalAmount, issuedDate, notesAr, notesEn }) => {
    const val = Number(principalAmount);
    if (val <= 0) return { ok: false, errorKey: 'finance.invalidAmount' };
    setData((prev) => ({
      ...prev,
      loans: [
        {
          id: `l_${Date.now()}`,
          fundId,
          borrowerMemberId,
          principalAmount: val,
          repaidAmount: 0,
          issuedDate,
          notesAr,
          notesEn: notesEn || notesAr,
          repayments: [],
        },
        ...prev.loans,
      ],
      funds: prev.funds.map((f) =>
        f.id === fundId ? { ...f, balance: Number((f.balance - val).toFixed(2)) } : f
      ),
    }));
    return { ok: true };
  };

  const repayLoan = (loanId, amount) => {
    const val = Number(amount);
    const loan = data.loans.find((l) => l.id === loanId);
    if (!loan || val <= 0) return { ok: false, errorKey: 'finance.invalidAmount' };
    if (val > loan.principalAmount - loan.repaidAmount + 0.001) {
      return { ok: false, errorKey: 'finance.repayExceeds' };
    }
    const today = new Date().toISOString().slice(0, 10);
    setData((prev) => ({
      ...prev,
      loans: prev.loans.map((l) =>
        l.id === loanId
          ? {
              ...l,
              repaidAmount: Number((l.repaidAmount + val).toFixed(2)),
              repayments: [...l.repayments, { id: `lr_${Date.now()}`, amount: val, date: today }],
            }
          : l
      ),
      funds: prev.funds.map((f) =>
        f.id === loan.fundId ? { ...f, balance: Number((f.balance + val).toFixed(2)) } : f
      ),
    }));
    return { ok: true };
  };

  /** FR-12 + DR-05: Sub-funds & Transfers with explicit Receiver Confirmation */
  const createSubFund = (nameAr, nameEn, initialBalance = 0) => {
    setData((prev) => ({
      ...prev,
      funds: [
        ...prev.funds,
        {
          id: `f_${Date.now()}`,
          nameAr,
          nameEn: nameEn || nameAr,
          type: 'sub',
          balance: Number(initialBalance) || 0,
        },
      ],
    }));
  };

  const initiateTransfer = ({ fromFundId, toFundId, amount, receiverUserId }) => {
    const val = Number(amount);
    if (fromFundId === toFundId) return { ok: false, errorKey: 'subFunds.sameFundError' };
    if (val <= 0) return { ok: false, errorKey: 'finance.invalidAmount' };
    const src = data.funds.find((f) => f.id === fromFundId);
    if (!src || src.balance < val) return { ok: false, errorKey: 'subFunds.insufficientFunds' };

    const receiver = data.users.find((u) => u.id === receiverUserId);
    const dst = data.funds.find((f) => f.id === toFundId);
    const now = new Date().toISOString();

    setData((prev) => ({
      ...prev,
      transfers: [
        {
          id: `t_${Date.now()}`,
          fromFundId,
          toFundId,
          amount: val,
          initiatedByUserId: currentUser?.id || 'u2',
          receiverUserId,
          status: 'pending_confirmation',
          initiatedAt: now,
          confirmedAt: null,
        },
        ...prev.transfers,
      ],
      notifications: receiver
        ? [
            {
              id: `nt_${Date.now()}`,
              recipientMemberId: receiver.memberId,
              type: 'transfer_request',
              messageAr: `طلب تأكيد استلام تحويل بمبلغ ${val} د.أ من ${src.nameAr} إلى ${dst?.nameAr || ''}.`,
              messageEn: `Transfer confirmation requested: ${val} JOD from ${src.nameEn} to ${dst?.nameEn || ''}.`,
              createdAt: now,
              isRead: false,
            },
            ...prev.notifications,
          ]
        : prev.notifications,
    }));
    return { ok: true };
  };

  const confirmTransfer = (transferId) => {
    const tr = data.transfers.find((t) => t.id === transferId);
    if (!tr || tr.status === 'confirmed') return false;
    setData((prev) => ({
      ...prev,
      transfers: prev.transfers.map((t) =>
        t.id === transferId
          ? { ...t, status: 'confirmed', confirmedAt: new Date().toISOString() }
          : t
      ),
      funds: prev.funds.map((f) => {
        if (f.id === tr.fromFundId) return { ...f, balance: Number((f.balance - tr.amount).toFixed(2)) };
        if (f.id === tr.toFundId) return { ...f, balance: Number((f.balance + tr.amount).toFixed(2)) };
        return f;
      }),
    }));
    return true;
  };

  /** FR-15 -> FR-17: Smart Reminder dispatch */
  const sendSmartReminder = (member, remainingAmount) => {
    const now = new Date().toISOString();
    setData((prev) => ({
      ...prev,
      notifications: [
        {
          id: `nr_${Date.now()}`,
          recipientMemberId: member.id,
          type: 'due_reminder',
          messageAr: `تذكير ذكي: يتبقى عليك ${remainingAmount} د.أ في مشاريع العائلة. أفضل وقت مقترح للسداد: يوم ${member.salaryDay || 28} من الشهر.`,
          messageEn: `Smart reminder: ${remainingAmount} JOD remains due across family projects. Suggested payment window: day ${member.salaryDay || 28}.`,
          createdAt: now,
          isRead: false,
        },
        ...prev.notifications,
      ],
    }));
  };

  /** FR-17: Notification read toggles */
  const markNotificationRead = (notifId) => {
    setData((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) => (n.id === notifId ? { ...n, isRead: true } : n)),
    }));
  };

  const markAllNotificationsRead = () => {
    if (!currentUser) return;
    setData((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) =>
        n.recipientMemberId === currentUser.memberId ? { ...n, isRead: true } : n
      ),
    }));
  };

  /** FR-19: Governance — appoint role & toggle granular permission */
  const updateUserRoleAndPermissions = (userId, newRole, newPerms) => {
    setData((prev) => ({
      ...prev,
      users: prev.users.map((u) =>
        u.id === userId
          ? {
              ...u,
              role: newRole,
              permissions: newPerms || { ...DEFAULT_USER_PERMISSIONS[newRole] },
            }
          : u
      ),
    }));
  };

  /** NFR-03: Export & Restore JSON snapshot */
  const restoreBackupSnapshot = (parsed) => {
    if (!parsed || !Array.isArray(parsed.members) || !Array.isArray(parsed.projects)) {
      return false;
    }
    setData(parsed);
    return true;
  };

  const resetDemoData = () => {
    setData(createInitialData());
  };

  const value = {
    data,
    currentUser,
    can,
    isLoading,
    simulatedError,
    setSimulatedError,
    triggerSimulatedLoading,
    loginWithCredentials,
    switchDemoRole,
    logout,
    saveMember,
    updateExemption,
    addKinship,
    getSuggestedRelatives,
    createProject,
    recordPayment,
    recordExpense,
    recordDonation,
    createLoan,
    repayLoan,
    createSubFund,
    initiateTransfer,
    confirmTransfer,
    sendSmartReminder,
    markNotificationRead,
    markAllNotificationsRead,
    updateUserRoleAndPermissions,
    restoreBackupSnapshot,
    resetDemoData,
  };

  return <AppStateContext.Provider value={value}>{children}</AppStateContext.Provider>;
}

export function useAppState() {
  const ctx = useContext(AppStateContext);
  if (!ctx) throw new Error('useAppState must be used inside AppStateProvider');
  return ctx;
}
