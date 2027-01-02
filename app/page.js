'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import PwaInstallPrompt from './pwa-install-prompt';
import PushNotifications from './push-notifications';
const { getWhatsAppPhoneNumber, normalizeNigeriaPhone } = require('@/lib/phone');
const { formatOrdinal, getBirthdayAge } = require('@/lib/birthday');
const {
  POST_INCORPORATION_PRESETS,
  DEFAULT_SUBTYPE_PRICES,
  detectInvoiceItemKind,
  getAvailableDashboardYears,
  getNextInvoiceNumberForYear,
  calculateAnnualReturnsDueDate,
  computeYearFinancials,
  computeReceiptServiceStats,
} = require('@/lib/service-stats');

// --- INLINE SVG ICONS FOR ZERO-DEPENDENCY SPEED & SSR SAFETY ---
const IconDashboard = () => <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="3" width="7" height="9" rx="1"/><rect x="14" y="3" width="7" height="5" rx="1"/><rect x="14" y="12" width="7" height="9" rx="1"/><rect x="3" y="16" width="7" height="5" rx="1"/></svg>;
const IconClients = () => <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>;
const IconServices = () => <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/><line x1="12" y1="11" x2="12" y2="17"/><line x1="9" y1="14" x2="15" y2="14"/></svg>;
const IconTransactions = () => <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="12" y1="1" x2="12" y2="23"/><path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/></svg>;
const IconInvoices = () => <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/><polyline points="10 9 9 9 8 9"/></svg>;
const IconReports = () => <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="6" y1="20" x2="6" y2="14"/></svg>;
const IconSettings = () => <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>;
const IconPlus = () => <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>;
const IconTrash = () => <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/><line x1="10" y1="11" x2="10" y2="17"/><line x1="14" y1="11" x2="14" y2="17"/></svg>;
const IconEdit = () => <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 1 1 3 3L12 15l-4 1 1-4z"/></svg>;
const IconDownload = () => <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>;
const IconMail = () => <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/><polyline points="22,6 12,13 2,6"/></svg>;
const IconSearch = () => <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>;
const IconAlert = () => <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>;
const IconCheck = () => <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12"/></svg>;
const IconCalendar = () => <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>;
const IconCake = () => <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M20 21v-8a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8"/><path d="M4 16s.5-1 2-1 2.5 2 4 2 2.5-2 4-2 2.5 2 4 2 2-1 2-1"/><path d="M2 21h20"/><path d="M7 8v3"/><path d="M12 8v3"/><path d="M17 8v3"/><path d="M7 4l.5-1 .5 1"/><path d="M12 4l.5-1 .5 1"/><path d="M17 4l.5-1 .5 1"/></svg>;

export default function Home() {
  const [activeTab, setActiveTab] = useState('dashboard');
  const [theme, setTheme] = useState('dark');
  const [dbType, setDbType] = useState('Local File');
  
  // Authentication State
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [authLoading, setAuthLoading] = useState(true);
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loginError, setLoginError] = useState('');
  const [loginLoading, setLoginLoading] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  
  // Data State
  const [clients, setClients] = useState([]);
  const [birthdayContacts, setBirthdayContacts] = useState([]);
  const [services, setServices] = useState([]);
  const [transactions, setTransactions] = useState([]);
  const [invoices, setInvoices] = useState([]);
  const [receipts, setReceipts] = useState([]);
  const [settings, setSettings] = useState({});
  const [loading, setLoading] = useState(true);

  // Search & Filter State
  const [txSearch, setTxSearch] = useState('');
  const [txTypeFilter, setTxTypeFilter] = useState('all');
  const [txCategoryFilter, setTxCategoryFilter] = useState('all');

  // Modal Open States
  const [isTxModalOpen, setIsTxModalOpen] = useState(false);
  const [isClientModalOpen, setIsClientModalOpen] = useState(false);
  const [isServiceModalOpen, setIsServiceModalOpen] = useState(false);
  const [isEditServiceModalOpen, setIsEditServiceModalOpen] = useState(false);
  const [isEmailModalOpen, setIsEmailModalOpen] = useState(false);
  const [emailDetails, setEmailDetails] = useState({ to: '', subject: '', body: '', filename: '', elementId: '' });
  const [emailSending, setEmailSending] = useState(false);

  // Form Inputs
  const [newTx, setNewTx] = useState({ type: 'income', category: 'Service Revenue', amount: '', date: new Date().toISOString().split('T')[0], description: '', account: 'Bank', client_id: '', service_id: '' });
  const [newClient, setNewClient] = useState({ name: '', director_name: '', email: '', phone: '', address: '', registration_type: '', registration_number: '', registration_date: '', annual_returns_due_date: '', annual_returns_status: 'pending', birthday: '' });
  const [newBirthdayContact, setNewBirthdayContact] = useState({ client_id: '', person_name: '', role: 'DIRECTOR', birth_month: '', birth_year: '', email: '', phone: '' });
  const [newService, setNewService] = useState({ name: '', price: '', description: '' });
  const [editService, setEditService] = useState({ id: '', name: '', price: '', description: '' });
  
  // Bulk Selection States
  const [selectedTxIds, setSelectedTxIds] = useState([]);
  const [selectedInvoiceIds, setSelectedInvoiceIds] = useState([]);
  const [selectedClientIds, setSelectedClientIds] = useState([]);
  const [selectedServiceIds, setSelectedServiceIds] = useState([]);
  
  // Annual Returns Tracker States
  const [arSubTab, setArSubTab] = useState('all');
  const [isARSyncModalOpen, setIsARSyncModalOpen] = useState(false);
  const [arSyncClient, setArSyncClient] = useState(null);
  const [arSyncLogLedger, setArSyncLogLedger] = useState(true);

  // AR Add Company Modal States
  const [isARAddCompanyOpen, setIsARAddCompanyOpen] = useState(false);
  const [arAddMode, setArAddMode] = useState('new'); // 'new' | 'existing'
  const [arNewCompany, setArNewCompany] = useState({ name: '', email: '', phone: '', address: '', registration_type: '', registration_date: '', annual_returns_due_date: '', annual_returns_status: 'pending' });
  const [arExistingClientId, setArExistingClientId] = useState('');
  const [arExistingRegDetails, setArExistingRegDetails] = useState({ registration_type: '', registration_date: '', annual_returns_due_date: '' });
  const [arClientSearch, setArClientSearch] = useState('');
  const [arSearchTerm, setArSearchTerm] = useState('');
  const [arCategoryFilter, setArCategoryFilter] = useState('all');
  const [arYearFilter, setArYearFilter] = useState('all');

  // Dashboard Year & Archive State (defaults to current year, e.g., 2027)
  const currentCalendarYear = new Date().getFullYear();
  const [dashboardYear, setDashboardYear] = useState(currentCalendarYear);
  const [showAllARRecords, setShowAllARRecords] = useState(false);
  const [showAllNewRegRecords, setShowAllNewRegRecords] = useState(false);

  const emptyExternalBusiness = {
    name: '',
    director_name: '',
    registration_type: 'Business Name',
    registration_number: '',
    registration_date: '',
    annual_returns_due_date: '',
    email: '',
    phone: '',
    address: '',
  };

  // Invoice Builder State
  const [invoiceClientMode, setInvoiceClientMode] = useState('existing'); // 'existing' | 'new'
  const [invoiceNewBusiness, setInvoiceNewBusiness] = useState(emptyExternalBusiness);
  const [invoiceClient, setInvoiceClient] = useState('');
  const [invoiceIssueDate, setInvoiceIssueDate] = useState(new Date().toISOString().split('T')[0]);
  const [invoiceDueDate, setInvoiceDueDate] = useState(new Date(new Date().getTime() + 14 * 24 * 60 * 60 * 1000).toISOString().split('T')[0]);
  const [invoiceItems, setInvoiceItems] = useState([{ service_id: '', item_kind: '', subtype: '', cost_price: '', description: '', quantity: 1, unit_price: '', amount: 0 }]);

  // Independent Receipt Modal State
  const [isIndependentReceiptOpen, setIsIndependentReceiptOpen] = useState(false);
  const [receiptSaving, setReceiptSaving] = useState(false);
  const [receiptClientMode, setReceiptClientMode] = useState('new'); // 'existing' | 'new'
  const [receiptClientId, setReceiptClientId] = useState('');
  const [receiptNewBusiness, setReceiptNewBusiness] = useState(emptyExternalBusiness);
  const [receiptPaymentDate, setReceiptPaymentDate] = useState(new Date().toISOString().split('T')[0]);
  const [receiptPaymentMethod, setReceiptPaymentMethod] = useState('Bank Transfer');
  const [receiptNotes, setReceiptNotes] = useState('');
  const [receiptItem, setReceiptItem] = useState({
    service_id: '',
    item_kind: 'annual_returns',
    subtype: 'Business Name',
    description: 'Annual Returns: Business Name',
    quantity: 1,
    unit_price: DEFAULT_SUBTYPE_PRICES.annual_returns['Business Name'],
    cost_price: 0,
  });
  const [invoiceDiscount, setInvoiceDiscount] = useState('');
  const [invoiceTax, setInvoiceTax] = useState(7.5); // Default 7.5%
  const [invoiceNotes, setInvoiceNotes] = useState('');
  const [editInvoice, setEditInvoice] = useState(null);
  
  // Receipt Viewer State
  const [selectedReceipt, setSelectedReceipt] = useState(null);
  const [selectedInvoice, setSelectedInvoice] = useState(null);
  const [invoiceAmountPaid, setInvoiceAmountPaid] = useState('');
  const [isEditReceiptModalOpen, setIsEditReceiptModalOpen] = useState(false);
  const [editReceipt, setEditReceipt] = useState(null);

  // Report Builder State
  const currentMonthStr = `${new Date().getFullYear()}-${String(new Date().getMonth() + 1).padStart(2, '0')}`;
  const [reportMonth, setReportMonth] = useState(currentMonthStr);

  // Robust Financial Statements State
  const [reportType, setReportType] = useState('monthly'); // 'monthly' | 'robust'
  const initialReportYear = String(new Date().getFullYear());
  const reportYears = Array.from({ length: 5 }, (_, offset) => String(Number(initialReportYear) - offset));
  const [robustPeriod, setRobustPeriod] = useState(initialReportYear);
  const [robustStart, setRobustStart] = useState(`${initialReportYear}-01-01`);
  const [robustEnd, setRobustEnd] = useState(`${initialReportYear}-12-31`);
  const [robustSubTab, setRobustSubTab] = useState('pl'); // 'pl', 'bs', 'cf', 'notes', 'fa', 'dep', 'tb', 'gl', 'coa', 'wp'
  const [robustData, setRobustData] = useState(null);
  const [robustLoading, setRobustLoading] = useState(false);

  // Invoice Edit Payment Modal State
  const [isEditPaymentModalOpen, setIsEditPaymentModalOpen] = useState(false);
  const [editPaymentInvoice, setEditPaymentInvoice] = useState(null);
  const [editPaymentAmount, setEditPaymentAmount] = useState('');
  const [editPaymentDate, setEditPaymentDate] = useState(new Date().toISOString().split('T')[0]);
  const [editPaymentMethod, setEditPaymentMethod] = useState('Bank Transfer');

  // Chart Refs for destruction on re-render
  const incomeTrendChartRef = useRef(null);
  const expenseBreakdownChartRef = useRef(null);

  const changeActiveTab = (tab) => {
    setActiveTab(tab);
    setSelectedTxIds([]);
    setSelectedInvoiceIds([]);
    setSelectedClientIds([]);
    setSelectedServiceIds([]);
  };

  // Currency Formatter
  const formatMoney = (value) => {
    return new Intl.NumberFormat('en-NG', { style: 'currency', currency: 'NGN', minimumFractionDigits: 0 }).format(value);
  };

  // FETCH ALL DATA
  const fetchData = async () => {
    try {
      setLoading(true);
      const fetchJson = async path => {
        const response = await fetch(path);
        const payload = await response.json();
        if (response.status === 401) {
          setIsLoggedIn(false);
          throw new Error('Your session has expired. Please sign in again.');
        }
        if (!response.ok) throw new Error(payload.error || `Unable to load ${path}.`);
        return payload;
      };
      const [resClients, resBirthdayContacts, resServices, resTransactions, resInvoices, resReceipts, resSettings] = await Promise.all([
        fetchJson('/api/clients'),
        fetchJson('/api/client-birthdays'),
        fetchJson('/api/services'),
        fetchJson('/api/transactions'),
        fetchJson('/api/invoices'),
        fetchJson('/api/receipts'),
        fetchJson('/api/settings'),
      ]);

      setClients(resClients);
      setBirthdayContacts(resBirthdayContacts);
      setServices(resServices);
      setTransactions(resTransactions);
      setInvoices(resInvoices);
      setReceipts(resReceipts);
      setSettings(resSettings);
      
      // Determine DB type
      if (resSettings.dbType) {
        setDbType(resSettings.dbType);
      }
      
      // Set Theme
      if (resSettings.theme) {
        setTheme(resSettings.theme);
        document.documentElement.setAttribute('data-theme', resSettings.theme);
      }
    } catch (err) {
      console.error('Failed to load portal data:', err);
    } finally {
      setLoading(false);
      setSelectedTxIds([]);
      setSelectedInvoiceIds([]);
      setSelectedClientIds([]);
      setSelectedServiceIds([]);
    }
  };

  // Verify the server-side session on mount.
  useEffect(() => {
    fetch('/api/auth')
      .then(response => response.json())
      .then(data => setIsLoggedIn(data.authenticated === true))
      .catch(error => {
        console.error('Failed to verify sign-in session:', error);
        setLoginError('Unable to verify your session. Please refresh and try again.');
      })
      .finally(() => setAuthLoading(false));
  }, []);

  // Fetch all data only when logged in
  useEffect(() => {
    if (isLoggedIn) {
      Promise.resolve().then(fetchData);
    }
  }, [isLoggedIn]);

  // Login handler
  const handleLogin = async (e) => {
    e.preventDefault();
    setLoginError('');
    setLoginLoading(true);
    try {
      const response = await fetch('/api/auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: loginEmail, password: loginPassword, rememberMe }),
      });
      const result = await response.json();
      if (response.ok) {
        setIsLoggedIn(true);
      } else {
        setLoginError(result.error || 'Unable to sign in. Please try again.');
      }
    } catch (error) {
      console.error('Sign-in failed:', error);
      setLoginError('Unable to connect to the sign-in service. Please try again.');
    } finally {
      setLoginLoading(false);
    }
  };

  // Logout handler
  const handleLogout = async () => {
    if (confirm('Are you sure you want to log out of the portal?')) {
      try {
        const response = await fetch('/api/auth', { method: 'DELETE' });
        if (!response.ok) throw new Error('The sign-out request failed.');
        setIsLoggedIn(false);
        setLoginEmail('');
        setLoginPassword('');
        setLoginError('');
      } catch (error) {
        console.error('Sign-out failed:', error);
        alert('Unable to sign out. Please try again.');
      }
    }
  };

  const fetchRobustStatements = useCallback(async () => {
    try {
      setRobustLoading(true);
      let url = '/api/financial-statements?';
      if (robustPeriod === 'custom') {
        url += `startDate=${robustStart}&endDate=${robustEnd}`;
      } else {
        url += `year=${robustPeriod}`;
      }
      const res = await fetch(url);
      const data = await res.json();
      if (data.error) {
        alert('Error generating reports: ' + data.error);
      } else {
        setRobustData(data);
      }
    } catch (err) {
      console.error(err);
      alert('Error fetching financial statements.');
    } finally {
      setRobustLoading(false);
    }
  }, [robustPeriod, robustStart, robustEnd]);

  useEffect(() => {
    if (reportType === 'robust') {
      Promise.resolve().then(fetchRobustStatements);
    }
  }, [reportType, fetchRobustStatements]);

  const destroyCharts = useCallback(() => {
    if (incomeTrendChartRef.current) {
      incomeTrendChartRef.current.destroy();
      incomeTrendChartRef.current = null;
    }
    if (expenseBreakdownChartRef.current) {
      expenseBreakdownChartRef.current.destroy();
      expenseBreakdownChartRef.current = null;
    }
  }, []);

  const renderDashboardCharts = useCallback(() => {
    destroyCharts();

    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const { monthlyIncome, monthlyExpenses, expenseCategories } = computeYearFinancials({
      year: dashboardYear,
      transactions,
      invoices,
    });

    const isDark = theme === 'dark';
    const textColor = isDark ? '#94A3B8' : '#475569';
    const gridColor = isDark ? '#202B3E' : '#E2E8F0';

    // Chart 1: Income Trend
    const ctxIncome = document.getElementById('incomeTrendChart');
    if (ctxIncome) {
      incomeTrendChartRef.current = new window.Chart(ctxIncome, {
        type: 'line',
        data: {
          labels: months,
          datasets: [
            {
              label: `${dashboardYear} Revenue`,
              data: monthlyIncome,
              borderColor: '#10B981',
              backgroundColor: 'rgba(16, 185, 129, 0.1)',
              borderWidth: 3,
              fill: true,
              tension: 0.35
            },
            {
              label: `${dashboardYear} Expenses`,
              data: monthlyExpenses,
              borderColor: '#EF4444',
              backgroundColor: 'rgba(239, 68, 68, 0.05)',
              borderWidth: 2,
              fill: true,
              tension: 0.35,
              borderDash: [5, 5]
            }
          ]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: {
            legend: {
              labels: { color: textColor, font: { family: 'Outfit' } }
            }
          },
          scales: {
            x: {
              grid: { color: gridColor },
              ticks: { color: textColor, font: { family: 'Outfit' } }
            },
            y: {
              beginAtZero: true,
              grid: { color: gridColor },
              ticks: { 
                color: textColor, 
                font: { family: 'Outfit' },
                callback: (value) => '₦' + (value >= 1000 ? (value / 1000) + 'k' : value)
              }
            }
          }
        }
      });
    }

    const expenseLabels = Object.keys(expenseCategories);
    const expenseValues = Object.values(expenseCategories);

    // Chart 2: Expense Breakdown
    const ctxExpense = document.getElementById('expenseBreakdownChart');
    if (ctxExpense && expenseLabels.length > 0) {
      expenseBreakdownChartRef.current = new window.Chart(ctxExpense, {
        type: 'doughnut',
        data: {
          labels: expenseLabels,
          datasets: [{
            data: expenseValues,
            backgroundColor: [
              '#EF4444', '#F59E0B', '#3B82F6', '#8B5CF6', '#EC4899', '#10B981', '#64748B'
            ],
            borderWidth: isDark ? 2 : 1,
            borderColor: isDark ? '#131B2A' : '#FFFFFF'
          }]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: {
            legend: {
              position: 'right',
              labels: { color: textColor, font: { family: 'Outfit', size: 11 } }
            }
          }
        }
      });
    }
  }, [destroyCharts, theme, transactions, invoices, dashboardYear]);

  // RENDER CHARTS
  useEffect(() => {
    if (activeTab === 'dashboard' && !loading && typeof window !== 'undefined' && window.Chart) {
      renderDashboardCharts();
    }
    return () => {
      destroyCharts();
    };
  }, [activeTab, loading, renderDashboardCharts, destroyCharts]);

  // TRIGGER THEME TOGGLE
  const toggleTheme = async () => {
    const nextTheme = theme === 'dark' ? 'light' : 'dark';
    setTheme(nextTheme);
    document.documentElement.setAttribute('data-theme', nextTheme);
    
    // Save to settings db
    try {
      const updated = { ...settings, theme: nextTheme };
      await fetch('/api/settings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          theme: nextTheme,
          senderEmail: updated.senderEmail || '',
          companyName: updated.companyName || '',
          companyAddress: updated.companyAddress || '',
          companyPhone: updated.companyPhone || '',
          bankDetails: updated.bankDetails || '',
        })
      });
      setSettings(updated);
    } catch (err) {
      console.error('Failed to save theme setting:', err);
    }
  };

  // --- ADD DATA OPERATIONS ---
  const handleAddTx = async (e) => {
    e.preventDefault();
    try {
      const selectedService = services.find(s => s.id === newTx.service_id);
      const dataToSend = {
        ...newTx,
        category: newTx.type === 'income' ? 'Service Revenue' : newTx.category,
        description: newTx.type === 'income' && selectedService 
          ? `Service rendered: ${selectedService.name} ${newTx.description ? '- ' + newTx.description : ''}`
          : newTx.description
      };
      
      const res = await fetch('/api/transactions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(dataToSend)
      });
      
      if (res.ok) {
        setIsTxModalOpen(false);
        setNewTx({ type: 'income', category: 'Service Revenue', amount: '', date: new Date().toISOString().split('T')[0], description: '', account: 'Bank', client_id: '', service_id: '' });
        fetchData();
      }
    } catch (err) {
      console.error(err);
    }
  };

  const calculateInitialDue = (type, regDateStr) => {
    if (!type || !regDateStr) return '';
    const date = new Date(regDateStr);
    const months = type === 'Business Name' ? 18 : 12;
    date.setMonth(date.getMonth() + months);
    return date.toISOString().split('T')[0];
  };

  // AR Add Company handlers
  const handleARNewCompanyTypeChange = (type) => {
    const dueDate = calculateInitialDue(type, arNewCompany.registration_date);
    setArNewCompany({ ...arNewCompany, registration_type: type, annual_returns_due_date: dueDate });
  };

  const handleARNewCompanyDateChange = (dateStr) => {
    const dueDate = calculateInitialDue(arNewCompany.registration_type, dateStr);
    setArNewCompany({ ...arNewCompany, registration_date: dateStr, annual_returns_due_date: dueDate });
  };

  const handleARExistingRegTypeChange = (type) => {
    const dueDate = calculateInitialDue(type, arExistingRegDetails.registration_date);
    setArExistingRegDetails({ ...arExistingRegDetails, registration_type: type, annual_returns_due_date: dueDate });
  };

  const handleARExistingRegDateChange = (dateStr) => {
    const dueDate = calculateInitialDue(arExistingRegDetails.registration_type, dateStr);
    setArExistingRegDetails({ ...arExistingRegDetails, registration_date: dateStr, annual_returns_due_date: dueDate });
  };

  const handleARAddCompanySubmit = async (e) => {
    e.preventDefault();
    try {
      if (arAddMode === 'new') {
        if (!arNewCompany.name || !arNewCompany.registration_type || !arNewCompany.registration_date) {
          alert('Please fill in company name, registration type, and registration date.');
          return;
        }
        const res = await fetch('/api/clients', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(arNewCompany)
        });
        if (!res.ok) { const err = await res.json(); alert('Error: ' + err.error); return; }
      } else {
        if (!arExistingClientId || !arExistingRegDetails.registration_type || !arExistingRegDetails.registration_date) {
          alert('Please select a client and fill in registration type and date.');
          return;
        }
        const clientToUpdate = clients.find(c => c.id === arExistingClientId);
        if (!clientToUpdate) { alert('Selected client not found.'); return; }
        const res = await fetch('/api/clients', {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            ...clientToUpdate,
            registration_type: arExistingRegDetails.registration_type,
            registration_date: arExistingRegDetails.registration_date,
            annual_returns_due_date: arExistingRegDetails.annual_returns_due_date,
            annual_returns_status: 'pending'
          })
        });
        if (!res.ok) { const err = await res.json(); alert('Error: ' + err.error); return; }
      }
      // Reset & close
      setIsARAddCompanyOpen(false);
      setArAddMode('new');
      setArNewCompany({ name: '', email: '', phone: '', address: '', registration_type: '', registration_date: '', annual_returns_due_date: '', annual_returns_status: 'pending' });
      setArExistingClientId('');
      setArExistingRegDetails({ registration_type: '', registration_date: '', annual_returns_due_date: '' });
      setArClientSearch('');
      fetchData();
    } catch (err) {
      console.error(err);
    }
  };

  const handleNewClientTypeChange = (type) => {
    const dueDate = calculateInitialDue(type, newClient.registration_date);
    setNewClient({
      ...newClient,
      registration_type: type,
      annual_returns_due_date: dueDate
    });
  };

  const handleNewClientDateChange = (dateStr) => {
    const dueDate = calculateInitialDue(newClient.registration_type, dateStr);
    setNewClient({
      ...newClient,
      registration_date: dateStr,
      annual_returns_due_date: dueDate
    });
  };

  const handleAddClient = async (e) => {
    e.preventDefault();
    try {
      const res = await fetch('/api/clients', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newClient)
      });
      if (res.ok) {
        setIsClientModalOpen(false);
        setNewClient({ name: '', director_name: '', email: '', phone: '', address: '', registration_type: '', registration_number: '', registration_date: '', annual_returns_due_date: '', annual_returns_status: 'pending', birthday: '' });
        fetchData();
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleMarkBirthdayWished = async (client) => {
    try {
      const response = await fetch('/api/clients', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...client, birthday_wished: true })
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'Unable to update birthday status.');
      await fetchData();
    } catch (err) {
      console.error('Unable to update client birthday status:', err);
      alert(err.message || 'Unable to update birthday status.');
    }
  };

  const handleAddBirthdayContact = async (event) => {
    event.preventDefault();
    try {
      const response = await fetch('/api/client-birthdays', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newBirthdayContact),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'Unable to save birthday contact.');
      setNewBirthdayContact({ client_id: '', person_name: '', role: 'DIRECTOR', birth_month: '', birth_year: '', email: '', phone: '' });
      await fetchData();
    } catch (error) {
      console.error('Unable to save birthday contact:', error);
      alert(error.message || 'Unable to save birthday contact.');
    }
  };

  const handleMarkBirthdayContactWished = async (birthday) => {
    try {
      const response = await fetch('/api/client-birthdays', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: birthday.id, wished_year: new Date().getFullYear() }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'Unable to update birthday status.');
      await fetchData();
    } catch (error) {
      console.error('Unable to update birthday contact status:', error);
      alert(error.message || 'Unable to update birthday status.');
    }
  };

  const handleDeleteBirthdayContact = async (birthday) => {
    if (!window.confirm(`Remove ${birthday.person_name}'s birthday from ${birthday.client_name}?`)) return;
    try {
      const response = await fetch('/api/client-birthdays', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: birthday.id }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'Unable to remove birthday contact.');
      await fetchData();
    } catch (error) {
      console.error('Unable to remove birthday contact:', error);
      alert(error.message || 'Unable to remove birthday contact.');
    }
  };

  const handleAddService = async (e) => {
    e.preventDefault();
    try {
      const res = await fetch('/api/services', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newService)
      });
      if (res.ok) {
        setIsServiceModalOpen(false);
        setNewService({ name: '', price: '', description: '' });
        fetchData();
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleEditServiceClick = (service) => {
    setEditService({
      id: service.id,
      name: service.name,
      price: service.price,
      description: service.description || ''
    });
    setIsEditServiceModalOpen(true);
  };

  const handleUpdateService = async (e) => {
    e.preventDefault();
    try {
      const res = await fetch('/api/services', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(editService)
      });
      if (res.ok) {
        setIsEditServiceModalOpen(false);
        setEditService({ id: '', name: '', price: '', description: '' });
        fetchData();
      } else {
        const error = await res.json();
        alert('Error updating service: ' + error.error);
      }
    } catch (err) {
      console.error(err);
    }
  };


  const handleDeleteClient = async (id) => {
    if (confirm('Are you sure you want to delete this client? Invoices and transactions will remain but references will be removed.')) {
      await fetch(`/api/clients?id=${id}`, { method: 'DELETE' });
      fetchData();
    }
  };

  const handleBulkDeleteClient = async () => {
    if (confirm(`Are you sure you want to delete the ${selectedClientIds.length} selected clients? Invoices and transactions will remain but references will be removed.`)) {
      try {
        const res = await fetch(`/api/clients?id=${selectedClientIds.join(',')}`, {
          method: 'DELETE'
        });
        if (res.ok) {
          setSelectedClientIds([]);
          fetchData();
        }
      } catch (err) {
        console.error(err);
      }
    }
  };

  const handleDeleteService = async (id) => {
    if (confirm('Are you sure you want to delete this service?')) {
      await fetch(`/api/services?id=${id}`, { method: 'DELETE' });
      fetchData();
    }
  };

  const handleBulkDeleteService = async () => {
    if (confirm(`Are you sure you want to delete the ${selectedServiceIds.length} selected services?`)) {
      try {
        const res = await fetch(`/api/services?id=${selectedServiceIds.join(',')}`, {
          method: 'DELETE'
        });
        if (res.ok) {
          setSelectedServiceIds([]);
          fetchData();
        }
      } catch (err) {
        console.error(err);
      }
    }
  };

  const handleDeleteTx = async (id) => {
    if (confirm('Delete this transaction? This will affect your reports and balance calculations.')) {
      await fetch(`/api/transactions?id=${id}`, { method: 'DELETE' });
      fetchData();
    }
  };

  const handleBulkDeleteTx = async () => {
    if (confirm(`Are you sure you want to delete the ${selectedTxIds.length} selected transactions? This will affect your reports and balance calculations.`)) {
      try {
        const res = await fetch(`/api/transactions?id=${selectedTxIds.join(',')}`, {
          method: 'DELETE'
        });
        if (res.ok) {
          setSelectedTxIds([]);
          fetchData();
        }
      } catch (err) {
        console.error(err);
      }
    }
  };

  const handleDeleteInvoice = async (id) => {
    if (confirm('Are you sure you want to delete this invoice? Related receipt and auto-payment will not be deleted, but the invoice record will be gone.')) {
      await fetch(`/api/invoices?id=${id}`, { method: 'DELETE' });
      fetchData();
    }
  };

  const handleBulkDeleteInvoice = async () => {
    if (confirm(`Are you sure you want to delete the ${selectedInvoiceIds.length} selected invoices? Related receipts and payments will not be deleted.`)) {
      try {
        const res = await fetch(`/api/invoices?id=${selectedInvoiceIds.join(',')}`, {
          method: 'DELETE'
        });
        if (res.ok) {
          setSelectedInvoiceIds([]);
          fetchData();
        }
      } catch (err) {
        console.error(err);
      }
    }
  };

  // --- INVOICE WORKSPACE ACTIONS ---
  const handleInvoiceItemChange = (index, field, value) => {
    const updated = [...invoiceItems];
    updated[index] = { ...updated[index], [field]: value };

    if (field === 'service_id') {
      if (value === '__preset:annual_returns') {
        updated[index].service_id = '';
        updated[index].item_kind = 'annual_returns';
        updated[index].subtype = 'Business Name';
        updated[index].unit_price = DEFAULT_SUBTYPE_PRICES.annual_returns['Business Name'];
        updated[index].description = 'Annual Returns: Business Name';
        updated[index].cost_price = 0;
      } else if (value === '__preset:new_registration') {
        const cacService = services.find(s => s.name === 'CAC Registration');
        updated[index].service_id = cacService ? cacService.id : '';
        updated[index].item_kind = 'new_registration';
        updated[index].subtype = 'Business Name';
        updated[index].unit_price = DEFAULT_SUBTYPE_PRICES.new_registration['Business Name'];
        updated[index].description = 'CAC Registration: Business Name';
        updated[index].cost_price = 0;
      } else if (value === '__preset:post_incorp') {
        updated[index].service_id = '';
        updated[index].item_kind = 'post_incorp';
        updated[index].subtype = '';
        updated[index].description = `Post-Incorporation: ${POST_INCORPORATION_PRESETS[0]}`;
        updated[index].unit_price = '';
        updated[index].cost_price = 0;
      } else {
        const service = services.find(s => s.id === value);
        if (service) {
          updated[index].unit_price = Number(service.price);
          updated[index].description = service.name;
          const detected = detectInvoiceItemKind({ service_id: service.id, description: service.name }, services);
          if (detected === 'new_registration') {
            updated[index].item_kind = 'new_registration';
            updated[index].subtype = 'Business Name';
            updated[index].unit_price = DEFAULT_SUBTYPE_PRICES.new_registration['Business Name'];
            updated[index].description = 'CAC Registration: Business Name';
            updated[index].cost_price = 0;
          } else if (detected === 'annual_returns') {
            updated[index].item_kind = 'annual_returns';
            updated[index].subtype = 'Business Name';
            updated[index].unit_price = DEFAULT_SUBTYPE_PRICES.annual_returns['Business Name'];
            updated[index].description = 'Annual Returns: Business Name';
            updated[index].cost_price = 0;
          } else {
            updated[index].item_kind = detected;
            updated[index].subtype = '';
            updated[index].cost_price = 0;
          }
        } else {
          updated[index].item_kind = '';
          updated[index].subtype = '';
          updated[index].cost_price = 0;
          updated[index].unit_price = 0;
          updated[index].description = '';
        }
      }
    }

    updated[index].amount = Number(updated[index].quantity || 0) * Number(updated[index].unit_price || 0);
    setInvoiceItems(updated);
  };

  const handleInvoiceItemSubtypeChange = (index, subtype, kindOverride = '') => {
    const updated = [...invoiceItems];
    const kind = kindOverride || updated[index].item_kind || detectInvoiceItemKind(updated[index], services);
    updated[index] = { ...updated[index], subtype, item_kind: kind };

    if (kind === 'annual_returns') {
      const defaultPrice = DEFAULT_SUBTYPE_PRICES.annual_returns[subtype];
      if (defaultPrice !== undefined) updated[index].unit_price = defaultPrice;
      updated[index].description = subtype ? `Annual Returns: ${subtype}` : 'Annual Returns';
    } else {
      const defaultPrice = DEFAULT_SUBTYPE_PRICES.new_registration[subtype];
      if (defaultPrice !== undefined) updated[index].unit_price = defaultPrice;
      updated[index].description = subtype ? `CAC Registration: ${subtype}` : 'CAC Registration';
    }

    updated[index].amount = Number(updated[index].quantity || 0) * Number(updated[index].unit_price || 0);
    setInvoiceItems(updated);
  };

  const addInvoiceItemRow = () => {
    setInvoiceItems([...invoiceItems, { service_id: '', item_kind: '', subtype: '', cost_price: '', description: '', quantity: 1, unit_price: '', amount: 0 }]);
  };

  const removeInvoiceItemRow = (index) => {
    if (invoiceItems.length > 1) {
      setInvoiceItems(invoiceItems.filter((_, i) => i !== index));
    }
  };

  // Invoice calculations
  const invoiceSubtotal = invoiceItems.reduce((sum, item) => sum + item.amount, 0);
  const invoiceTaxAmount = (invoiceSubtotal - Number(invoiceDiscount || 0)) * (invoiceTax / 100);
  const invoiceTotal = invoiceSubtotal - Number(invoiceDiscount || 0) + invoiceTaxAmount;

  // Auto-generate invoice number scoped to the issue date's year (e.g. TCL-2027-001)
  const getNextInvoiceNumber = () => {
    return getNextInvoiceNumberForYear(invoices, invoiceIssueDate);
  };

  const getAnnualReturnDetails = (client) => {
    if (!client || !client.registration_type || !client.annual_returns_due_date) return null;
    const type = client.registration_type;
    const dueDateStr = client.annual_returns_due_date;
    
    // Official CAC filing fee breakdown
    let filingFee = 5500;
    if (type === 'NGO') {
      filingFee = 10000;
    } else {
      // Both Business Name and Limited Company are ₦5,500
      filingFee = 5500;
    }

    const serviceFee = 3000;
    let penalty = 0;
    
    const nowDate = new Date();
    const due = new Date(dueDateStr);
    
    const isOverdue = nowDate > due;
    
    if (isOverdue) {
      const dueYear = due.getFullYear();
      const yearsOverdue = Math.max(1, nowDate.getFullYear() - dueYear);
      penalty = 5000 * yearsOverdue;
    }
    
    return {
      filingFee,
      serviceFee,
      penalty,
      total: filingFee + serviceFee + penalty,
      isOverdue
    };
  };

  const addOneYear = (dateStr) => {
    if (!dateStr) return '';
    const date = new Date(dateStr);
    date.setFullYear(date.getFullYear() + 1);
    return date.toISOString().split('T')[0];
  };

  const triggerARSyncModal = (client) => {
    setArSyncClient(client);
    setIsARSyncModalOpen(true);
  };

  const handleCompleteAnnualReturn = async () => {
    if (!arSyncClient) return;
    const details = getAnnualReturnDetails(arSyncClient);
    const nextDue = addOneYear(arSyncClient.annual_returns_due_date);
    
    if (arSyncLogLedger && details) {
      try {
        await fetch('/api/transactions', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            type: 'income',
            category: 'Service Revenue',
            amount: Number(details.total),
            date: new Date().toISOString().split('T')[0],
            description: `Annual Returns Filing - ${arSyncClient.name} (For Due Date ${arSyncClient.annual_returns_due_date})`,
            account: 'Bank',
            client_id: arSyncClient.id
          })
        });
      } catch (err) {
        console.error('Failed to log annual return payment in ledger:', err);
      }
    }
    
    try {
      const res = await fetch('/api/clients', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...arSyncClient,
          annual_returns_due_date: nextDue,
          annual_returns_status: 'pending'
        })
      });
      
      if (res.ok) {
        alert('Annual returns completed successfully and moved to next due date!');
        setIsARSyncModalOpen(false);
        setArSyncClient(null);
        fetchData();
      } else {
        const error = await res.json();
        alert('Error updating client: ' + error.error);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleCreateInvoice = async (status = 'unpaid') => {
    if (invoiceClientMode === 'existing' && !invoiceClient) {
      alert('Please select a client first, or switch to "New / External Business".');
      return;
    }
    if (invoiceClientMode === 'new' && !invoiceNewBusiness.name.trim()) {
      alert('Please enter the business / entity name.');
      return;
    }

    const invoiceNum = getNextInvoiceNumber();
    
    // Determine status based on payment or button
    let finalStatus = status;
    let finalAmountPaid = Number(invoiceAmountPaid || 0);
    if (status === 'paid') {
      finalAmountPaid = invoiceTotal;
      finalStatus = 'paid';
    } else if (Number(invoiceAmountPaid || 0) >= invoiceTotal) {
      finalStatus = 'paid';
    }

    const totalCostPrice = invoiceItems.reduce((sum, item) => sum + Number(item.cost_price || 0), 0);
    
    const invoiceData = {
      invoice_number: invoiceNum,
      client_id: invoiceClientMode === 'existing' ? invoiceClient : null,
      ...(invoiceClientMode === 'new' ? { new_client: invoiceNewBusiness } : {}),
      issue_date: invoiceIssueDate,
      due_date: invoiceDueDate,
      status: finalStatus,
      discount: Number(invoiceDiscount || 0),
      tax: invoiceTax,
      total: invoiceTotal,
      amount_paid: finalAmountPaid,
      cost_price: totalCostPrice,
      bank_details: settings.bankDetails || '',
      notes: invoiceNotes,
      items: invoiceItems.map(item => ({
        service_id: item.service_id || null,
        subtype: item.subtype || null,
        cost_price: Number(item.cost_price || 0),
        description: item.description,
        quantity: Number(item.quantity),
        unit_price: Number(item.unit_price),
        amount: Number(item.amount)
      }))
    };

    try {
      const res = await fetch('/api/invoices', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(invoiceData)
      });

      if (res.ok) {
        const addedToAR = invoiceClientMode === 'new' && invoiceNewBusiness.registration_type && invoiceNewBusiness.registration_date;
        alert(`Invoice ${invoiceNum} created successfully!${addedToAR ? '\nThe new business has also been added to your Annual Returns reminder tracker.' : ''}`);
        // Reset builder
        setInvoiceClient('');
        setInvoiceClientMode('existing');
        setInvoiceNewBusiness(emptyExternalBusiness);
        setInvoiceItems([{ service_id: '', item_kind: '', subtype: '', cost_price: '', description: '', quantity: 1, unit_price: '', amount: 0 }]);
        setInvoiceDiscount('');
        setInvoiceAmountPaid('');
        setInvoiceNotes('');
        fetchData();
        changeActiveTab('invoices');
      } else {
        const error = await res.json();
        alert('Error creating invoice: ' + error.error);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleOpenIndependentReceipt = () => {
    setReceiptClientMode('new');
    setReceiptClientId('');
    setReceiptNewBusiness(emptyExternalBusiness);
    setReceiptPaymentDate(new Date().toISOString().split('T')[0]);
    setReceiptPaymentMethod('Bank Transfer');
    setReceiptNotes('');
    setReceiptItem({
      service_id: '',
      item_kind: 'annual_returns',
      subtype: 'Business Name',
      description: 'Annual Returns: Business Name',
      quantity: 1,
      unit_price: DEFAULT_SUBTYPE_PRICES.annual_returns['Business Name'],
      cost_price: 0,
    });
    setIsIndependentReceiptOpen(true);
  };

  const handleReceiptServiceSelect = (value) => {
    if (value === '__preset:annual_returns') {
      const subtype = receiptClientMode === 'new' && receiptNewBusiness.registration_type
        ? receiptNewBusiness.registration_type
        : (receiptItem.subtype || 'Business Name');
      setReceiptItem({
        ...receiptItem,
        service_id: '',
        item_kind: 'annual_returns',
        subtype,
        description: `Annual Returns: ${subtype}`,
        unit_price: DEFAULT_SUBTYPE_PRICES.annual_returns[subtype] ?? 8500,
        cost_price: 0,
      });
    } else if (value === '__preset:new_registration') {
      const cacService = services.find(s => s.name === 'CAC Registration');
      const subtype = receiptClientMode === 'new' && receiptNewBusiness.registration_type
        ? receiptNewBusiness.registration_type
        : (receiptItem.subtype || 'Business Name');
      setReceiptItem({
        ...receiptItem,
        service_id: cacService ? cacService.id : '',
        item_kind: 'new_registration',
        subtype,
        description: `CAC Registration: ${subtype}`,
        unit_price: DEFAULT_SUBTYPE_PRICES.new_registration[subtype] ?? 40000,
        cost_price: 0,
      });
    } else if (value === '__preset:post_incorp') {
      setReceiptItem({
        ...receiptItem,
        service_id: '',
        item_kind: 'post_incorp',
        subtype: '',
        description: `Post-Incorporation: ${POST_INCORPORATION_PRESETS[0]}`,
        unit_price: '',
        cost_price: 0,
      });
    } else {
      const service = services.find(s => s.id === value);
      if (service) {
        const detected = detectInvoiceItemKind({ service_id: service.id, description: service.name }, services);
        if (detected === 'new_registration' || detected === 'annual_returns') {
          const subtype = receiptClientMode === 'new' && receiptNewBusiness.registration_type
            ? receiptNewBusiness.registration_type
            : 'Business Name';
          const table = DEFAULT_SUBTYPE_PRICES[detected];
          setReceiptItem({
            ...receiptItem,
            service_id: service.id,
            item_kind: detected,
            subtype,
            description: `${detected === 'annual_returns' ? 'Annual Returns' : 'CAC Registration'}: ${subtype}`,
            unit_price: table[subtype],
            cost_price: 0,
          });
        } else {
          setReceiptItem({
            ...receiptItem,
            service_id: service.id,
            item_kind: detected,
            subtype: '',
            description: service.name,
            unit_price: Number(service.price),
            cost_price: 0,
          });
        }
      } else {
        setReceiptItem({ ...receiptItem, service_id: '', item_kind: '', subtype: '', description: '', unit_price: '', cost_price: 0 });
      }
    }
  };

  const handleReceiptSubtypeChange = (subtype) => {
    const kind = receiptItem.item_kind === 'new_registration' ? 'new_registration' : 'annual_returns';
    const table = DEFAULT_SUBTYPE_PRICES[kind];
    setReceiptItem({
      ...receiptItem,
      subtype,
      item_kind: kind,
      description: `${kind === 'annual_returns' ? 'Annual Returns' : 'CAC Registration'}: ${subtype}`,
      unit_price: table[subtype] ?? receiptItem.unit_price,
    });
  };

  const handleCreateIndependentReceipt = async (e) => {
    e.preventDefault();
    if (receiptClientMode === 'existing' && !receiptClientId) {
      alert('Please select an existing client or switch to "New / External Business".');
      return;
    }
    if (receiptClientMode === 'new' && !receiptNewBusiness.name.trim()) {
      alert('Please enter the business / entity name.');
      return;
    }
    if (!receiptItem.description.trim() || Number(receiptItem.unit_price) <= 0 || Number(receiptItem.quantity) <= 0) {
      alert('Please enter a service description, positive quantity, and amount received.');
      return;
    }

    setReceiptSaving(true);
    try {
      const res = await fetch('/api/receipts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode: 'independent',
          client_id: receiptClientMode === 'existing' ? receiptClientId : null,
          ...(receiptClientMode === 'new' ? { new_client: receiptNewBusiness } : {}),
          payment_date: receiptPaymentDate,
          payment_method: receiptPaymentMethod,
          notes: receiptNotes,
          item: {
            service_id: receiptItem.service_id || null,
            subtype: receiptItem.subtype || null,
            description: receiptItem.description.trim(),
            quantity: Number(receiptItem.quantity),
            unit_price: Number(receiptItem.unit_price),
            cost_price: Number(receiptItem.cost_price || 0),
          },
        }),
      });
      const payload = await res.json();
      if (!res.ok) throw new Error(payload.error || 'Unable to save receipt.');

      setIsIndependentReceiptOpen(false);
      await fetchData();
      setSelectedReceipt(payload.receipt);
      const addedToAR = receiptClientMode === 'new' && receiptNewBusiness.registration_type && receiptNewBusiness.registration_date;
      if (addedToAR) {
        alert(`Receipt ${payload.receipt.receipt_number} saved!\n"${receiptNewBusiness.name.trim()}" has been automatically added to your Annual Returns reminder tracker.`);
      }
    } catch (err) {
      alert(err.message);
    } finally {
      setReceiptSaving(false);
    }
  };

  const renderExternalBusinessFields = (business, setBusiness, idPrefix, onRegistrationTypeSync = null) => {
    const handleField = (field, value) => {
      const next = { ...business, [field]: value };
      if (field === 'registration_type' || field === 'registration_date') {
        next.annual_returns_due_date = calculateAnnualReturnsDueDate(
          field === 'registration_type' ? value : next.registration_type,
          field === 'registration_date' ? value : next.registration_date
        );
      }
      setBusiness(next);
      if (field === 'registration_type' && onRegistrationTypeSync) {
        onRegistrationTypeSync(value);
      }
    };

    return (
      <div className="external-business-box">
        <div className="external-business-note">
          Fill in the external business details below. Once saved, it will automatically be added to your Clients &amp; <strong>Annual Returns</strong> reminder tracker.
        </div>

        <div className="form-row">
          <div className="form-group">
            <label htmlFor={`${idPrefix}-name`}>Business / Entity Name *</label>
            <input
              id={`${idPrefix}-name`}
              type="text"
              required
              value={business.name}
              onChange={(e) => handleField('name', e.target.value)}
              placeholder="e.g. Sunrise Ventures Ltd"
            />
          </div>
          <div className="form-group">
            <label htmlFor={`${idPrefix}-director`}>Name of Director / Contact</label>
            <input
              id={`${idPrefix}-director`}
              type="text"
              value={business.director_name}
              onChange={(e) => handleField('director_name', e.target.value)}
              placeholder="e.g. Adewale Johnson"
            />
          </div>
        </div>

        <div className="form-row">
          <div className="form-group">
            <label htmlFor={`${idPrefix}-regtype`}>Registration Type</label>
            <select
              id={`${idPrefix}-regtype`}
              value={business.registration_type}
              onChange={(e) => handleField('registration_type', e.target.value)}
            >
              <option value="Business Name">Business Name</option>
              <option value="Limited Company">Limited Company</option>
              <option value="NGO">NGO</option>
              <option value="">None / Other</option>
            </select>
          </div>
          <div className="form-group">
            <label htmlFor={`${idPrefix}-regnum`}>Business Registration No. (BN / RC / IT)</label>
            <input
              id={`${idPrefix}-regnum`}
              type="text"
              value={business.registration_number}
              onChange={(e) => handleField('registration_number', e.target.value)}
              placeholder="e.g. BN 3456789 or RC 1234567"
            />
          </div>
        </div>

        <div className="form-row">
          <div className="form-group">
            <label htmlFor={`${idPrefix}-regdate`}>Date of Incorporation / Registration</label>
            <input
              id={`${idPrefix}-regdate`}
              type="date"
              value={business.registration_date}
              onChange={(e) => handleField('registration_date', e.target.value)}
            />
          </div>
          <div className="form-group">
            <label htmlFor={`${idPrefix}-ardue`}>Next Annual Returns Due Date</label>
            <input
              id={`${idPrefix}-ardue`}
              type="date"
              value={business.annual_returns_due_date}
              onChange={(e) => handleField('annual_returns_due_date', e.target.value)}
            />
          </div>
        </div>

        <div className="form-row">
          <div className="form-group">
            <label htmlFor={`${idPrefix}-email`}>Email Address</label>
            <input
              id={`${idPrefix}-email`}
              type="email"
              value={business.email}
              onChange={(e) => handleField('email', e.target.value)}
              placeholder="e.g. info@business.com"
            />
          </div>
          <div className="form-group">
            <label htmlFor={`${idPrefix}-phone`}>Phone Number</label>
            <input
              id={`${idPrefix}-phone`}
              type="text"
              value={business.phone}
              onChange={(e) => handleField('phone', e.target.value)}
              placeholder="e.g. 0803 123 4567"
            />
          </div>
        </div>

        <div className="form-group" style={{ marginBottom: 0 }}>
          <label htmlFor={`${idPrefix}-address`}>Business Address</label>
          <input
            id={`${idPrefix}-address`}
            type="text"
            value={business.address}
            onChange={(e) => handleField('address', e.target.value)}
            placeholder="Street address, city, state"
          />
        </div>
      </div>
    );
  };

  const handleMarkInvoiceAsPaid = async (invoiceId) => {
    const paymentDate = new Date().toISOString().split('T')[0];
    try {
      const res = await fetch('/api/invoices', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: invoiceId,
          status: 'paid',
          payment_date: paymentDate,
          payment_method: 'Bank Transfer',
          account: 'Bank'
        })
      });

      if (res.ok) {
        alert('Invoice marked as paid! Receipt generated and income logged.');
        fetchData();
      }
    } catch (err) {
      console.error(err);
    }
  };

  const openEditReceipt = (receipt) => {
    setEditReceipt({
      id: receipt.id,
      receipt_number: receipt.receipt_number,
      payment_date: receipt.payment_date,
      amount: String(receipt.amount),
      payment_method: receipt.payment_method,
    });
    setIsEditReceiptModalOpen(true);
  };

  const handleUpdateReceipt = async (e) => {
    e.preventDefault();
    if (!editReceipt) return;
    try {
      const res = await fetch('/api/receipts', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: editReceipt.id,
          payment_date: editReceipt.payment_date,
          amount: Number(editReceipt.amount),
          payment_method: editReceipt.payment_method,
        }),
      });
      const payload = await res.json();
      if (!res.ok) throw new Error(payload.error || 'Unable to update receipt.');
      setIsEditReceiptModalOpen(false);
      setEditReceipt(null);
      if (selectedReceipt?.id === payload.id) {
        setSelectedReceipt({
          ...selectedReceipt,
          ...payload,
        });
      }
      await fetchData();
    } catch (err) {
      alert(err.message);
    }
  };

  const openEditInvoice = (invoice) => {
    setEditInvoice({
      id: invoice.id,
      invoice_number: invoice.invoice_number,
      client_id: invoice.client_id || '',
      issue_date: invoice.issue_date,
      due_date: invoice.due_date,
      discount: String(invoice.discount || 0),
      tax: String(invoice.tax || 0),
      bank_details: invoice.bank_details || '',
      notes: invoice.notes || '',
      amount_paid: Number(invoice.amount_paid || 0),
      items: (invoice.items || []).map(item => ({
        service_id: item.service_id || '',
        item_kind: detectInvoiceItemKind(item, services),
        subtype: item.subtype || '',
        cost_price: String(item.cost_price || 0),
        description: item.description || '',
        quantity: Number(item.quantity),
        unit_price: Number(item.unit_price),
        amount: Number(item.amount),
      })),
    });
    setSelectedInvoice(null);
  };

  const handleEditInvoiceItemChange = (index, field, value) => {
    const updatedItems = [...editInvoice.items];
    const item = { ...updatedItems[index], [field]: value };
    if (field === 'service_id') {
      if (value === '__preset:annual_returns') {
        item.service_id = '';
        item.item_kind = 'annual_returns';
        item.subtype = 'Business Name';
        item.description = 'Annual Returns: Business Name';
        item.cost_price = '0';
        item.unit_price = DEFAULT_SUBTYPE_PRICES.annual_returns['Business Name'];
      } else if (value === '__preset:new_registration') {
        const cacService = services.find(entry => entry.name === 'CAC Registration');
        item.service_id = cacService ? cacService.id : '';
        item.item_kind = 'new_registration';
        item.subtype = 'Business Name';
        item.description = 'CAC Registration: Business Name';
        item.cost_price = '0';
        item.unit_price = DEFAULT_SUBTYPE_PRICES.new_registration['Business Name'];
      } else if (value === '__preset:post_incorp') {
        item.service_id = '';
        item.item_kind = 'post_incorp';
        item.subtype = '';
        item.description = `Post-Incorporation: ${POST_INCORPORATION_PRESETS[0]}`;
        item.cost_price = '0';
        item.unit_price = '';
      } else {
        const service = services.find(entry => entry.id === value);
        if (service) {
          const detected = detectInvoiceItemKind({ service_id: service.id, description: service.name }, services);
          item.item_kind = detected;
          if (detected === 'new_registration') {
            item.subtype = 'Business Name';
            item.description = 'CAC Registration: Business Name';
            item.cost_price = '0';
            item.unit_price = DEFAULT_SUBTYPE_PRICES.new_registration['Business Name'];
          } else if (detected === 'annual_returns') {
            item.subtype = 'Business Name';
            item.description = 'Annual Returns: Business Name';
            item.cost_price = '0';
            item.unit_price = DEFAULT_SUBTYPE_PRICES.annual_returns['Business Name'];
          } else {
            item.subtype = '';
            item.description = service.name;
            item.cost_price = '0';
            item.unit_price = Number(service.price);
          }
        } else {
          item.item_kind = '';
          item.subtype = '';
          item.description = '';
          item.cost_price = '0';
          item.unit_price = '';
        }
      }
    }
    item.amount = Number(item.quantity || 0) * Number(item.unit_price || 0);
    updatedItems[index] = item;
    setEditInvoice({ ...editInvoice, items: updatedItems });
  };

  const handleEditInvoiceSubtypeChange = (index, subtype) => {
    const updatedItems = [...editInvoice.items];
    const kind = updatedItems[index].item_kind || detectInvoiceItemKind(updatedItems[index], services);
    const item = { ...updatedItems[index], subtype, item_kind: kind };
    const priceTable = kind === 'annual_returns'
      ? DEFAULT_SUBTYPE_PRICES.annual_returns
      : DEFAULT_SUBTYPE_PRICES.new_registration;
    if (priceTable[subtype] !== undefined) {
      item.unit_price = priceTable[subtype];
      item.description = kind === 'annual_returns'
        ? `Annual Returns: ${subtype}`
        : `CAC Registration: ${subtype}`;
    }
    item.amount = Number(item.quantity || 0) * Number(item.unit_price || 0);
    updatedItems[index] = item;
    setEditInvoice({ ...editInvoice, items: updatedItems });
  };

  const handleUpdateInvoice = async (e) => {
    e.preventDefault();
    if (!editInvoice) return;
    try {
      const res = await fetch('/api/invoices', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...editInvoice,
          discount: Number(editInvoice.discount || 0),
          tax: Number(editInvoice.tax || 0),
          items: editInvoice.items.map(item => ({
            ...item,
            quantity: Number(item.quantity),
            unit_price: Number(item.unit_price),
            cost_price: Number(item.cost_price || 0),
          })),
        }),
      });
      const payload = await res.json();
      if (!res.ok) throw new Error(payload.error || 'Unable to update invoice.');
      setInvoices(current => current.map(invoice => invoice.id === payload.id ? payload : invoice));
      setEditInvoice(null);
      await fetchData();
    } catch (err) {
      alert(err.message);
    }
  };

  const handleSendInvoiceReminder = async (invoice) => {
    try {
      const response = await fetch('/api/email/reminder', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ invoiceId: invoice.id }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'Unable to send payment reminder.');
      alert(`Payment reminder sent for invoice ${invoice.invoice_number}.`);
    } catch (error) {
      console.error('Payment reminder failed:', error);
      alert(error.message || 'Unable to send payment reminder.');
    }
  };

  const handleSendClientEmail = async (client, type, birthdayContact = null, recipientEmail = client.email) => {
    try {
      const response = await fetch('/api/email/client-message', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          clientId: client.id,
          type,
          ...(birthdayContact ? { birthdayContactId: birthdayContact.id } : {}),
        }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'Unable to send email.');
      alert(`${type === 'birthday' ? 'Birthday wishes' : 'Annual returns reminder'} sent to ${recipientEmail}.`);
    } catch (error) {
      console.error('Client email failed:', error);
      alert(error.message || 'Unable to send email.');
    }
  };

  const handleOpenEditPayment = (inv) => {
    const balance = Number(inv.total) - Number(inv.amount_paid || 0);
    setEditPaymentInvoice(inv);
    setEditPaymentAmount(balance > 0 ? String(balance) : '');
    setEditPaymentDate(new Date().toISOString().split('T')[0]);
    setEditPaymentMethod('Bank Transfer');
    setIsEditPaymentModalOpen(true);
  };

  const handleSubmitEditPayment = async (e) => {
    e.preventDefault();
    if (!editPaymentInvoice) return;
    const amountNum = Number(editPaymentAmount);
    const balance = Number(editPaymentInvoice.total) - Number(editPaymentInvoice.amount_paid || 0);
    if (amountNum <= 0 || amountNum > balance) {
      alert(`Please enter an amount between ₦1 and the remaining balance of ${formatMoney(balance)}.`);
      return;
    }
    const isFullPayment = amountNum >= balance;
    try {
      const res = await fetch('/api/invoices', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: editPaymentInvoice.id,
          status: isFullPayment ? 'paid' : 'unpaid',
          payment_date: editPaymentDate,
          payment_method: editPaymentMethod,
          account: 'Bank',
          partial_amount: amountNum,
          is_partial: !isFullPayment
        })
      });
      if (res.ok) {
        alert(isFullPayment ? 'Full payment recorded! Invoice marked as Paid.' : `Partial payment of ${formatMoney(amountNum)} recorded. Remaining balance updated.`);
        setIsEditPaymentModalOpen(false);
        setEditPaymentInvoice(null);
        fetchData();
      } else {
        const err = await res.json();
        alert('Error: ' + err.error);
      }
    } catch (err) {
      console.error(err);
    }
  };

  // --- PDF DOWNLOAD (html2pdf) ---
  const downloadPdf = (elementId, filename) => {
    if (typeof window === 'undefined' || !window.html2pdf) {
      alert('PDF module is loading, please wait a moment...');
      return;
    }
    const element = document.getElementById(elementId);
    if (!element) return;

    const isOffscreen = elementId === 'robust-financial-pack-print';
    let originalStyle = '';
    if (isOffscreen) {
      originalStyle = element.getAttribute('style') || '';
      element.setAttribute('style', 'position: relative; background-color: #FFFFFF; padding: 40px; color: #0F172A; width: 800px; margin: 0 auto;');
    }

    const opt = {
      margin:       [0.4, 0.4, 0.4, 0.4],
      filename:     filename,
      image:        { type: 'jpeg', quality: 0.98 },
      html2canvas:  { scale: 2, useCORS: true },
      jsPDF:        { unit: 'in', format: 'letter', orientation: 'portrait' }
    };

    window.html2pdf().set(opt).from(element).save().then(() => {
      if (isOffscreen) {
        element.setAttribute('style', originalStyle);
      }
    }).catch(err => {
      console.error(err);
      if (isOffscreen) {
        element.setAttribute('style', originalStyle);
      }
    });
  };

  // --- EMAIL PDF SENDING ---
  const triggerEmailModal = (elementId, filename, defaultEmail, type = 'Invoice') => {
    setEmailDetails({
      to: defaultEmail || '',
      subject: `${type} from Titobiloba Consults Limited`,
      body: `Hello,\n\nPlease find attached your ${type.toLowerCase()} details. Thank you for your continued business.\n\nBest regards,\nTitobiloba Consults Limited`,
      filename,
      elementId,
      type
    });
    setIsEmailModalOpen(true);
  };

  const handleSendEmail = async (e) => {
    e.preventDefault();
    if (typeof window === 'undefined' || !window.html2pdf) {
      alert('PDF module is loading, please wait...');
      return;
    }

    setEmailSending(true);
    const element = document.getElementById(emailDetails.elementId);
    if (!element) {
      setEmailSending(false);
      alert('Element not found.');
      return;
    }

    const isOffscreen = emailDetails.elementId === 'robust-financial-pack-print';
    let originalStyle = '';
    if (isOffscreen) {
      originalStyle = element.getAttribute('style') || '';
      element.setAttribute('style', 'position: relative; background-color: #FFFFFF; padding: 40px; color: #0F172A; width: 800px; margin: 0 auto;');
    }

    const opt = {
      margin:       [0.4, 0.4, 0.4, 0.4],
      filename:     emailDetails.filename,
      image:        { type: 'jpeg', quality: 0.98 },
      html2canvas:  { scale: 2, useCORS: true },
      jsPDF:        { unit: 'in', format: 'letter', orientation: 'portrait' }
    };

    try {
      // Generate PDF string in browser
      const pdfBase64 = await window.html2pdf().set(opt).from(element).outputPdf('datauristring');
      
      if (isOffscreen) {
        element.setAttribute('style', originalStyle);
      }

      const res = await fetch('/api/email', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          to: emailDetails.to,
          subject: emailDetails.subject,
          htmlBody: emailDetails.body,
          filename: emailDetails.filename,
          pdfBase64: pdfBase64
        })
      });

      const result = await res.json();
      if (res.ok) {
        alert('Email sent successfully with PDF attached!');
        setIsEmailModalOpen(false);
      } else {
        alert('Error sending email: ' + result.error);
      }
    } catch (err) {
      console.error(err);
      if (isOffscreen) {
        element.setAttribute('style', originalStyle);
      }
      alert('Failed to process and send email: ' + err.message);
    } finally {
      setEmailSending(false);
    }
  };

  // --- SETTINGS FORM SAVE ---
  const handleSaveSettings = async (e) => {
    e.preventDefault();
    try {
      const res = await fetch('/api/settings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          theme: settings.theme || 'dark',
          senderEmail: settings.senderEmail || '',
          companyName: settings.companyName || '',
          companyAddress: settings.companyAddress || '',
          companyPhone: settings.companyPhone || '',
          bankDetails: settings.bankDetails || '',
        })
      });
      if (res.ok) {
        alert('Settings saved successfully!');
        fetchData();
      }
    } catch (err) {
      console.error(err);
    }
  };

  // --- YEAR-SCOPED STATS COMPUTATIONS ---
  const availableDashboardYears = getAvailableDashboardYears({
    transactions,
    invoices,
    receipts,
    currentYear: currentCalendarYear,
  });
  const isArchivedDashboard = dashboardYear < currentCalendarYear;

  const yearFinancials = computeYearFinancials({
    year: dashboardYear,
    transactions,
    invoices,
  });
  const yearServiceStats = computeReceiptServiceStats({
    year: dashboardYear,
    receipts,
    invoices,
    clients,
    services,
  });

  const archivedYearSummaries = availableDashboardYears
    .filter(yr => yr < currentCalendarYear)
    .map(yr => ({
      ...computeYearFinancials({ year: yr, transactions, invoices }),
      receiptsCount: computeReceiptServiceStats({ year: yr, receipts, invoices, clients, services }).totalReceiptsCount,
    }));

  const totalRevenue = yearFinancials.revenue;
  const totalExpenses = yearFinancials.expenses;
  const netProfit = yearFinancials.netProfit;
  const profitMargin = yearFinancials.profitMargin;
  const outstandingPayments = yearFinancials.outstandingPayments;
  const accountBalances = yearFinancials.accountBalances;
  const accountYearMovement = yearFinancials.accountYearMovement;

  const handleSelectDashboardYear = (yr) => {
    setDashboardYear(Number(yr));
    setShowAllARRecords(false);
    setShowAllNewRegRecords(false);
    const bodyEl = document.querySelector('.content-body');
    if (bodyEl) bodyEl.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Analytics Calculations (scoped to selected dashboardYear)
  const getAnalyticsInsights = () => {
    const list = [];
    const monthNames = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

    // Compare latest two months with income in the selected year
    const activeMonths = yearFinancials.monthlyIncome
      .map((amt, idx) => ({ idx, amt }))
      .filter(m => m.amt > 0);

    if (activeMonths.length >= 2) {
      const prev = activeMonths[activeMonths.length - 2];
      const curr = activeMonths[activeMonths.length - 1];
      const change = ((curr.amt - prev.amt) / prev.amt) * 100;
      if (change >= 0) {
        list.push({ text: `Revenue increased by <strong>${change.toFixed(0)}%</strong> in ${monthNames[curr.idx]} compared to ${monthNames[prev.idx]} ${dashboardYear}.`, type: 'success' });
      } else {
        list.push({ text: `Revenue decreased by <strong>${Math.abs(change).toFixed(0)}%</strong> in ${monthNames[curr.idx]} compared to ${monthNames[prev.idx]} ${dashboardYear}.`, type: 'warning' });
      }
    } else if (!yearFinancials.hasData && yearServiceStats.totalReceiptsCount === 0) {
      list.push({ text: `<strong>${dashboardYear} is ready!</strong> Create your first ${dashboardYear} invoice or receipt to track income, expenses, and filing counts live.`, type: 'info' });
    }

    // Top Selling Service in selected year
    const serviceRevenue = {};
    yearFinancials.transactions.forEach(t => {
      if (t.type === 'income' && t.service_id) {
        const s = services.find(srv => srv.id === t.service_id);
        if (s) {
          serviceRevenue[s.name] = (serviceRevenue[s.name] || 0) + Number(t.amount);
        }
      }
    });

    let topService = '';
    let topServiceAmt = 0;
    Object.entries(serviceRevenue).forEach(([name, amt]) => {
      if (amt > topServiceAmt) {
        topService = name;
        topServiceAmt = amt;
      }
    });

    if (topService) {
      list.push({ text: `<strong>${topService}</strong> generated the highest ${dashboardYear} service revenue: <strong>${formatMoney(topServiceAmt)}</strong>.`, type: 'success' });
    }

    // Top Expense Category in selected year
    let topExpenseCat = '';
    let topExpenseAmt = 0;
    Object.entries(yearFinancials.expenseCategories).forEach(([cat, amt]) => {
      if (amt > topExpenseAmt) {
        topExpenseCat = cat;
        topExpenseAmt = amt;
      }
    });

    if (topExpenseCat) {
      list.push({ text: `<strong>${topExpenseCat}</strong> was your highest ${dashboardYear} expense category: <strong>${formatMoney(topExpenseAmt)}</strong>.`, type: 'danger' });
    }

    // Filing & receipt count summary
    if (yearServiceStats.totalReceiptsCount > 0) {
      list.push({
        text: `<strong>${yearServiceStats.totalReceiptsCount} receipt(s)</strong> logged in ${dashboardYear}: <strong>${yearServiceStats.annualReturns.total}</strong> annual returns, <strong>${yearServiceStats.newRegistrations.total}</strong> new registrations, <strong>${yearServiceStats.otherServices.total}</strong> other services.`,
        type: 'success',
      });
    }

    // Outstanding Invoices count in selected year
    if (yearFinancials.unpaidInvoicesCount > 0) {
      list.push({ text: `You have <strong>${yearFinancials.unpaidInvoicesCount} unpaid ${dashboardYear} invoice(s)</strong> outstanding, totaling <strong>${formatMoney(outstandingPayments)}</strong>.`, type: 'warning' });
    } else if (yearFinancials.totalInvoicesCount > 0) {
      list.push({ text: `All ${dashboardYear} invoices have been settled. No outstanding invoices!`, type: 'success' });
    }

    // Client counts
    const activeClientsCount = clients.length;
    list.push({ text: `You have <strong>${activeClientsCount} registered clients</strong> in your ledger database.`, type: 'info' });

    // Annual Returns insights
    const overdueAR = clients.filter(c => {
      const details = getAnnualReturnDetails(c);
      return details && details.isOverdue && c.annual_returns_status === 'pending';
    }).length;

    const dueSoonAR = clients.filter(c => {
      const details = getAnnualReturnDetails(c);
      if (!details || details.isOverdue || c.annual_returns_status !== 'pending') return false;
      const due = new Date(c.annual_returns_due_date);
      const today = new Date();
      return (due - today) <= 60 * 24 * 60 * 60 * 1000;
    }).length;

    const upcomingAR = clients.filter(c => {
      if (!c.registration_type || !c.annual_returns_due_date) return false;
      if (c.annual_returns_status === 'done') return false;
      const details = getAnnualReturnDetails(c);
      if (!details || details.isOverdue) return false;
      const due = new Date(c.annual_returns_due_date);
      const today = new Date();
      return (due - today) > 60 * 24 * 60 * 60 * 1000;
    }).length;

    if (overdueAR > 0) {
      list.push({ text: `You have <strong>${overdueAR} overdue annual return filing(s)</strong> that require immediate attention.`, type: 'danger' });
    }
    if (dueSoonAR > 0) {
      list.push({ text: `You have <strong>${dueSoonAR} annual return filing(s) due soon</strong> (within 60 days).`, type: 'warning' });
    }
    if (upcomingAR > 0) {
      list.push({ text: `You have <strong>${upcomingAR} upcoming annual return filing(s)</strong> scheduled.`, type: 'info' });
    }

    return list;
  };

  // --- REPORT GENERATOR FILTERING ---
  const generateMonthlyReportData = () => {
    const [year, month] = reportMonth.split('-');
    const monthName = new Date(year, parseInt(month) - 1, 1).toLocaleString('default', { month: 'long' });
    
    // Filter transactions for that specific month & year
    const monthTxs = transactions.filter(t => {
      const txDate = new Date(t.date);
      return txDate.getFullYear() === parseInt(year) && (txDate.getMonth() + 1) === parseInt(month);
    });

    const monthRevenue = monthTxs.filter(t => t.type === 'income').reduce((sum, t) => sum + Number(t.amount), 0);
    const monthExpenses = monthTxs.filter(t => t.type === 'expense').reduce((sum, t) => sum + Number(t.amount), 0);
    const monthNetProfit = monthRevenue - monthExpenses;

    // Revenue by service
    const serviceBreakdown = {};
    monthTxs.forEach(t => {
      if (t.type === 'income' && t.service_id) {
        const s = services.find(srv => srv.id === t.service_id);
        const name = s ? s.name : 'Other Services';
        serviceBreakdown[name] = (serviceBreakdown[name] || 0) + Number(t.amount);
      } else if (t.type === 'income') {
        serviceBreakdown['Miscellaneous Revenue'] = (serviceBreakdown['Miscellaneous Revenue'] || 0) + Number(t.amount);
      }
    });

    // Expenses by category
    const expenseBreakdown = {};
    monthTxs.forEach(t => {
      if (t.type === 'expense') {
        expenseBreakdown[t.category] = (expenseBreakdown[t.category] || 0) + Number(t.amount);
      }
    });

    // Invoices generated in this month
    const monthInvoices = invoices.filter(inv => {
      const invDate = new Date(inv.issue_date);
      return invDate.getFullYear() === parseInt(year) && (invDate.getMonth() + 1) === parseInt(month);
    });

    const outstandingInves = monthInvoices.filter(inv => inv.status === 'unpaid').reduce((sum, inv) => sum + Number(inv.total), 0);

    return {
      monthName,
      year,
      revenue: monthRevenue,
      expenses: monthExpenses,
      profit: monthNetProfit,
      services: Object.entries(serviceBreakdown),
      expensesCats: Object.entries(expenseBreakdown),
      invoicesCount: monthInvoices.length,
      outstanding: outstandingInves,
      txCount: monthTxs.length
    };
  };

  const reportData = generateMonthlyReportData();

  // --- FILTERED TRANSACTIONS LEDGER ---
  const filteredTransactions = transactions.filter(t => {
    // Search filter
    const matchesSearch = t.description.toLowerCase().includes(txSearch.toLowerCase()) || 
                          t.category.toLowerCase().includes(txSearch.toLowerCase()) ||
                          t.account.toLowerCase().includes(txSearch.toLowerCase());
    
    // Type filter
    const matchesType = txTypeFilter === 'all' ? true : t.type === txTypeFilter;

    // Category filter
    const matchesCategory = txCategoryFilter === 'all' ? true : t.category === txCategoryFilter;

    return matchesSearch && matchesType && matchesCategory;
  });

  const getARBadgeCount = () => {
    let count = 0;
    const today = new Date();
    clients.forEach(c => {
      if (c.registration_type && c.annual_returns_due_date && c.annual_returns_status === 'pending') {
        const due = new Date(c.annual_returns_due_date);
        if (today > due || (due - today) <= 60 * 24 * 60 * 60 * 1000) {
          count++;
        }
      }
    });
    return count;
  };
  const arBadgeCount = getARBadgeCount();

  // Birthday badge counts birthdays in the current month that still need wishes.
  const today = new Date();
  const todayMMDD = `${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
  const birthdayMonth = today.getMonth() + 1;
  const birthdayYear = today.getFullYear();
  const birthdayTodayCount = clients.filter(c => c.birthday === todayMMDD && !c.birthday_wished).length +
    birthdayContacts.filter(contact =>
      Number(contact.birth_month) === birthdayMonth &&
      Number(contact.wished_year) !== birthdayYear
    ).length;

  if (authLoading) {
    return (
      <div className="login-page-wrapper">
        <div className="login-card" role="status">Checking your sign-in session...</div>
      </div>
    );
  }

  if (!isLoggedIn) {
    return (
      <div className="login-page-wrapper">
        <div className="login-card">
          <div className="login-brand-header">
            <div className="login-logo-container">
              <img src="/logo.jpeg" alt="Titobiloba Consults Limited Logo" className="login-logo-img" />
            </div>
            <div className="login-title-group">
              <h2 className="login-title">TCL Portal</h2>
              <p className="login-subtitle">Sign in to access your business accounts</p>
            </div>
          </div>

          <form onSubmit={handleLogin} style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
            {loginError && (
              <div className="login-error-alert">
                <IconAlert />
                <span>{loginError}</span>
              </div>
            )}

            <div className="form-group" style={{ marginBottom: '0px' }}>
              <label htmlFor="email-input">Email Address</label>
              <div className="login-input-wrapper">
                <div className="login-input-icon">
                  <IconMail />
                </div>
                <input
                  id="email-input"
                  type="email"
                  placeholder="titobilobaconsultslimited@gmail.com"
                  value={loginEmail}
                  onChange={(e) => setLoginEmail(e.target.value)}
                  required
                  autoFocus
                />
              </div>
            </div>

            <div className="form-group" style={{ marginBottom: '0px' }}>
              <label htmlFor="password-input">Password</label>
              <div className="login-input-wrapper">
                <div className="login-input-icon">
                  <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>
                </div>
                <input
                  id="password-input"
                  type={showPassword ? "text" : "password"}
                  placeholder="••••••••••••"
                  value={loginPassword}
                  onChange={(e) => setLoginPassword(e.target.value)}
                  required
                />
                <button
                  type="button"
                  className="password-toggle-btn"
                  onClick={() => setShowPassword(!showPassword)}
                  title={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? (
                    <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"/><line x1="1" y1="1" x2="23" y2="23"/></svg>
                  ) : (
                    <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>
                  )}
                </button>
              </div>
            </div>

            <div className="login-form-options">
              <label className="remember-me-label">
                <input
                  type="checkbox"
                  className="remember-me-checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                />
                Remember Me
              </label>
              <a href="#" className="forgot-password-link" onClick={(e) => { e.preventDefault(); alert("Contact system administrator to reset password."); }}>
                Forgot Password?
              </a>
            </div>

            <button type="submit" className="login-action-btn" disabled={loginLoading}>
              {loginLoading ? (
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <div className="db-indicator pg" style={{ width: '12px', height: '12px' }} />
                  Verifying...
                </div>
              ) : (
                <>
                  Sign In
                  <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="5" y1="12" x2="19" y2="12"/><polyline points="12 5 19 12 12 19"/></svg>
                </>
              )}
            </button>
          </form>

          <div className="login-footer-info">
            <PwaInstallPrompt />
            &copy; {new Date().getFullYear()} Titobiloba Consults Limited. All rights reserved.
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="app-container">
      {/* SIDEBAR NAVIGATION */}
      <aside className="app-sidebar">
        <div className="sidebar-logo">
          <img src="/logo.jpeg" alt="TCL Logo" className="logo-img" style={{ width: '32px', height: '32px', borderRadius: '4px', objectFit: 'cover' }} />
          <span>TCL Portal</span>
        </div>
        
        <ul className="sidebar-nav">
          <li className={`nav-item ${activeTab === 'dashboard' ? 'active' : ''}`}>
            <button onClick={() => changeActiveTab('dashboard')}>
              <IconDashboard /> Dashboard
            </button>
          </li>
          <li className={`nav-item ${activeTab === 'clients' ? 'active' : ''}`}>
            <button onClick={() => changeActiveTab('clients')}>
              <IconClients /> Clients
            </button>
          </li>
          <li className={`nav-item ${activeTab === 'services' ? 'active' : ''}`}>
            <button onClick={() => changeActiveTab('services')}>
              <IconServices /> Services
            </button>
          </li>
          <li className={`nav-item ${activeTab === 'transactions' ? 'active' : ''}`}>
            <button onClick={() => changeActiveTab('transactions')}>
              <IconTransactions /> Transactions
            </button>
          </li>
          <li className={`nav-item ${activeTab === 'invoices' ? 'active' : ''}`}>
            <button onClick={() => changeActiveTab('invoices')}>
              <IconInvoices /> Invoices & Receipts
            </button>
          </li>
          <li className={`nav-item ${activeTab === 'annual_returns' ? 'active' : ''}`}>
            <button onClick={() => changeActiveTab('annual_returns')} style={{ display: 'flex', alignItems: 'center', width: '100%' }}>
              <IconCalendar />
              <span style={{ marginLeft: '12px' }}>Annual Returns</span>
              {arBadgeCount > 0 && (
                <span style={{ 
                  marginLeft: 'auto', 
                  backgroundColor: 'var(--accent-red)', 
                  color: 'white', 
                  fontSize: '0.7rem', 
                  fontWeight: '700', 
                  padding: '2px 6px', 
                  borderRadius: '10px'
                }}>
                  {arBadgeCount}
                </span>
              )}
            </button>
          </li>
          <li className={`nav-item ${activeTab === 'birthdays' ? 'active' : ''}`}>
            <button onClick={() => changeActiveTab('birthdays')} style={{ display: 'flex', alignItems: 'center', width: '100%' }}>
              <IconCake />
              <span style={{ marginLeft: '12px' }}>Birthdays</span>
              {birthdayTodayCount > 0 && (
                <span style={{
                  marginLeft: 'auto',
                  backgroundColor: '#EC4899',
                  color: 'white',
                  fontSize: '0.7rem',
                  fontWeight: '700',
                  padding: '2px 6px',
                  borderRadius: '10px'
                }}>
                  {birthdayTodayCount}
                </span>
              )}
            </button>
          </li>
          <li className={`nav-item ${activeTab === 'reports' ? 'active' : ''}`}>
            <button onClick={() => changeActiveTab('reports')}>
              <IconReports /> Monthly Reports
            </button>
          </li>
          <li className={`nav-item ${activeTab === 'settings' ? 'active' : ''}`}>
            <button onClick={() => changeActiveTab('settings')}>
              <IconSettings /> Settings
            </button>
          </li>
          <li className="nav-item logout-nav-item">
            <button onClick={handleLogout}>
              <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></svg>
              Logout
            </button>
          </li>
        </ul>

        <div className="sidebar-footer">
          <div className="db-badge">
            <span>Database:</span>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
              <div className={`db-indicator ${dbType === 'PostgreSQL' ? 'pg' : 'local'}`} />
              <strong>{dbType}</strong>
            </div>
          </div>
        </div>
      </aside>

      {/* MAIN CONTAINER */}
      <main className="app-main">
        {/* HEADER */}
        <header className="app-header">
          <div className="header-title">
            <h1>{activeTab.charAt(0).toUpperCase() + activeTab.slice(1).replace('_', ' ')}</h1>
          </div>
          <div className="header-actions">
            <PwaInstallPrompt />
            <span className="date-indicator">
              {new Date().toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
            </span>
            <button className="theme-toggle" onClick={toggleTheme} title="Toggle Dark/Light Mode">
              {theme === 'dark' ? (
                <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="5"/><line x1="12" y1="1" x2="12" y2="3"/><line x1="12" y1="21" x2="12" y2="23"/><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/><line x1="1" y1="12" x2="3" y2="12"/><line x1="21" y1="12" x2="23" y2="12"/><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/></svg>
              ) : (
                <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>
              )}
            </button>
          </div>
        </header>

        {/* WORKSPACE CONTENT */}
        <div className="content-body">
          {loading ? (
            <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100%', gap: '12px' }}>
              <div className="db-indicator pg" style={{ width: '16px', height: '16px' }} />
              <p>Loading database records...</p>
            </div>
          ) : (
            <div className="tab-content">
              {/* TAB 1: OVERVIEW DASHBOARD */}
              {activeTab === 'dashboard' && (
                <div className="dashboard-grid">
                  {/* YEAR SWITCHER & ARCHIVE BAR */}
                  <div className="dashboard-year-bar">
                    <div className="dashboard-year-heading">
                      <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
                        <h2 style={{ fontSize: '1.35rem', fontWeight: '700', margin: 0 }}>
                          {dashboardYear} Sales Dashboard
                        </h2>
                        <span className={`year-status-pill ${isArchivedDashboard ? 'archived' : 'live'}`}>
                          {isArchivedDashboard ? 'Archived' : 'Active'}
                        </span>
                      </div>
                      <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginTop: '4px' }}>
                        {isArchivedDashboard
                          ? `Viewing archived ${dashboardYear} financial records, trends, and receipt counts.`
                          : `Live ${dashboardYear} income, expenses, and receipt-backed filing & registration counts.`}
                      </p>
                    </div>

                    <div className="dashboard-year-actions">
                      <div className="year-switcher-group" role="tablist" aria-label="Dashboard year selector">
                        {availableDashboardYears.map(yr => {
                          const isCurrent = yr === currentCalendarYear;
                          const isSelected = yr === dashboardYear;
                          return (
                            <button
                              key={yr}
                              type="button"
                              role="tab"
                              aria-selected={isSelected}
                              className={`year-switch-btn ${isSelected ? 'active' : ''} ${!isCurrent ? 'is-archive' : ''}`}
                              onClick={() => handleSelectDashboardYear(yr)}
                            >
                              {yr}{isCurrent ? ' Live' : ' Archive'}
                            </button>
                          );
                        })}
                      </div>
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={handleOpenIndependentReceipt}
                      >
                        <IconPlus /> New Receipt
                      </button>
                      <button
                        type="button"
                        className="btn btn-primary btn-sm"
                        onClick={() => {
                          setInvoiceIssueDate(`${currentCalendarYear}-${String(new Date().getMonth() + 1).padStart(2, '0')}-${String(new Date().getDate()).padStart(2, '0')}`);
                          changeActiveTab('invoices');
                        }}
                      >
                        <IconPlus /> New {currentCalendarYear} Invoice
                      </button>
                    </div>
                  </div>

                  {/* ARCHIVED BANNER WHEN VIEWING OLDER YEAR */}
                  {isArchivedDashboard && (
                    <div className="archive-banner">
                      <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                        <IconAlert />
                        <span>
                          You are viewing the <strong>archived {dashboardYear} dashboard</strong>. All figures, charts, and counts below are locked to {dashboardYear}.
                        </span>
                      </div>
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={() => handleSelectDashboardYear(currentCalendarYear)}
                      >
                        Back to {currentCalendarYear} Live
                      </button>
                    </div>
                  )}

                  {/* TOP KPI STATS */}
                  <div className="stats-row">
                    <div className="stat-card revenue">
                      <div className="stat-header">
                        <span className="stat-title">{dashboardYear} Revenue</span>
                        <div className="stat-icon"><IconTransactions /></div>
                      </div>
                      <span className="stat-value">{formatMoney(totalRevenue)}</span>
                      <span className="stat-meta positive">
                        {isArchivedDashboard ? <span>Archived {dashboardYear} Earnings</span> : <span>Live {dashboardYear} Earnings</span>}
                      </span>
                    </div>

                    <div className="stat-card expenses">
                      <div className="stat-header">
                        <span className="stat-title">{dashboardYear} Expenses</span>
                        <div className="stat-icon" style={{color: '#EF4444'}}><IconTrash /></div>
                      </div>
                      <span className="stat-value">{formatMoney(totalExpenses)}</span>
                      <span className="stat-meta">Fuel, Logistics, Marketing & Direct Costs</span>
                    </div>

                    <div className="stat-card profit">
                      <div className="stat-header">
                        <span className="stat-title">{dashboardYear} Net Profit</span>
                        <div className="stat-icon" style={{color: '#3B82F6'}}><IconReports /></div>
                      </div>
                      <span className="stat-value">{formatMoney(netProfit)}</span>
                      <span className={`stat-meta ${netProfit >= 0 ? 'positive' : 'negative'}`}>
                        Margin: <span>{profitMargin.toFixed(0)}%</span>
                      </span>
                    </div>

                    <div className="stat-card outstanding">
                      <div className="stat-header">
                        <span className="stat-title">Outstanding ({dashboardYear})</span>
                        <div className="stat-icon" style={{color: '#F59E0B'}}><IconInvoices /></div>
                      </div>
                      <span className="stat-value">{formatMoney(outstandingPayments)}</span>
                      <span className="stat-meta">
                        {yearFinancials.unpaidInvoicesCount} unpaid invoice(s) in {dashboardYear}
                      </span>
                    </div>
                  </div>

                  {/* SERVICE & FILING ACTIVITY TRACKER (FROM RECEIPTS) */}
                  <div className="service-tracker-section">
                    <div className="service-tracker-header">
                      <div>
                        <h3 style={{ fontSize: '1.1rem', fontWeight: '700', margin: 0 }}>
                          {dashboardYear} Service & Filing Counts (From Receipts)
                        </h3>
                        <p style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', marginTop: '3px' }}>
                          Automatically counts Annual Returns, New Registrations, and Post-Incorporation / Other Services whenever a {dashboardYear} receipt is recorded.
                        </p>
                      </div>
                      <span className="tracker-summary-badge">
                        {yearServiceStats.totalReceiptsCount} Receipt{yearServiceStats.totalReceiptsCount === 1 ? '' : 's'} &bull; {formatMoney(yearServiceStats.totalReceiptsAmount)}
                      </span>
                    </div>

                    <div className="service-tracker-grid">
                      {/* CARD 1: ANNUAL RETURNS */}
                      <div className="tracker-card ar-card">
                        <div className="tracker-card-head">
                          <div>
                            <span className="tracker-card-title">Annual Returns</span>
                            <span className="tracker-card-sub">Business Name, Limited & NGO</span>
                          </div>
                          <span className="tracker-total-pill">{yearServiceStats.annualReturns.total}</span>
                        </div>

                        <div className="tracker-entity-grid">
                          <div className="tracker-entity-box">
                            <span className="entity-label">Business Name</span>
                            <strong className="entity-count">{yearServiceStats.annualReturns.businessName}</strong>
                          </div>
                          <div className="tracker-entity-box">
                            <span className="entity-label">Limited Company</span>
                            <strong className="entity-count">{yearServiceStats.annualReturns.limitedCompany}</strong>
                          </div>
                          <div className="tracker-entity-box">
                            <span className="entity-label">NGO</span>
                            <strong className="entity-count">{yearServiceStats.annualReturns.ngo}</strong>
                          </div>
                        </div>
                        {yearServiceStats.annualReturns.unspecified > 0 && (
                          <div style={{ fontSize: '0.78rem', color: 'var(--accent-yellow)', marginTop: '6px' }}>
                            +{yearServiceStats.annualReturns.unspecified} unspecified entity type
                          </div>
                        )}

                        <div className="tracker-records-wrap">
                          <div className="tracker-records-header">
                            <span>Client / Business Name &amp; Date</span>
                            {yearServiceStats.annualReturns.records.length > 4 && (
                              <button
                                type="button"
                                className="tracker-toggle-btn"
                                onClick={() => setShowAllARRecords(prev => !prev)}
                              >
                                {showAllARRecords ? 'Show less' : `View all (${yearServiceStats.annualReturns.records.length})`}
                              </button>
                            )}
                          </div>
                          {yearServiceStats.annualReturns.records.length === 0 ? (
                            <p className="tracker-empty">No {dashboardYear} annual return receipts yet.</p>
                          ) : (
                            <ul className="tracker-records-list">
                              {(showAllARRecords
                                ? yearServiceStats.annualReturns.records
                                : yearServiceStats.annualReturns.records.slice(0, 4)
                              ).map(rec => (
                                <li key={rec.id} className="tracker-record-row">
                                  <div className="tracker-record-main">
                                    <strong>{rec.clientName}</strong>
                                    <span className="tracker-entity-tag">{rec.entityType}{rec.quantity > 1 ? ` ×${rec.quantity}` : ''}</span>
                                  </div>
                                  <span className="tracker-record-date">{rec.date}</span>
                                </li>
                              ))}
                            </ul>
                          )}
                        </div>
                      </div>

                      {/* CARD 2: NEW REGISTRATIONS */}
                      <div className="tracker-card reg-card">
                        <div className="tracker-card-head">
                          <div>
                            <span className="tracker-card-title">New Registrations</span>
                            <span className="tracker-card-sub">Business Name, Limited & NGO</span>
                          </div>
                          <span className="tracker-total-pill">{yearServiceStats.newRegistrations.total}</span>
                        </div>

                        <div className="tracker-entity-grid">
                          <div className="tracker-entity-box">
                            <span className="entity-label">Business Name</span>
                            <strong className="entity-count">{yearServiceStats.newRegistrations.businessName}</strong>
                          </div>
                          <div className="tracker-entity-box">
                            <span className="entity-label">Limited Company</span>
                            <strong className="entity-count">{yearServiceStats.newRegistrations.limitedCompany}</strong>
                          </div>
                          <div className="tracker-entity-box">
                            <span className="entity-label">NGO</span>
                            <strong className="entity-count">{yearServiceStats.newRegistrations.ngo}</strong>
                          </div>
                        </div>
                        {yearServiceStats.newRegistrations.unspecified > 0 && (
                          <div style={{ fontSize: '0.78rem', color: 'var(--accent-yellow)', marginTop: '6px' }}>
                            +{yearServiceStats.newRegistrations.unspecified} unspecified entity type
                          </div>
                        )}

                        <div className="tracker-records-wrap">
                          <div className="tracker-records-header">
                            <span>Client / Business Name &amp; Date</span>
                            {yearServiceStats.newRegistrations.records.length > 4 && (
                              <button
                                type="button"
                                className="tracker-toggle-btn"
                                onClick={() => setShowAllNewRegRecords(prev => !prev)}
                              >
                                {showAllNewRegRecords ? 'Show less' : `View all (${yearServiceStats.newRegistrations.records.length})`}
                              </button>
                            )}
                          </div>
                          {yearServiceStats.newRegistrations.records.length === 0 ? (
                            <p className="tracker-empty">No {dashboardYear} new registration receipts yet.</p>
                          ) : (
                            <ul className="tracker-records-list">
                              {(showAllNewRegRecords
                                ? yearServiceStats.newRegistrations.records
                                : yearServiceStats.newRegistrations.records.slice(0, 4)
                              ).map(rec => (
                                <li key={rec.id} className="tracker-record-row">
                                  <div className="tracker-record-main">
                                    <strong>{rec.clientName}</strong>
                                    <span className="tracker-entity-tag reg">{rec.entityType}{rec.quantity > 1 ? ` ×${rec.quantity}` : ''}</span>
                                  </div>
                                  <span className="tracker-record-date">{rec.date}</span>
                                </li>
                              ))}
                            </ul>
                          )}
                        </div>
                      </div>

                      {/* CARD 3: OTHER SERVICES & POST-INCORPORATION */}
                      <div className="tracker-card other-card">
                        <div className="tracker-card-head">
                          <div>
                            <span className="tracker-card-title">Other &amp; Post-Incorp</span>
                            <span className="tracker-card-sub">
                              {yearServiceStats.otherServices.postIncorporationTotal} Post-Incorp &bull; {yearServiceStats.otherServices.otherTotal} Other
                            </span>
                          </div>
                          <span className="tracker-total-pill">{yearServiceStats.otherServices.total}</span>
                        </div>

                        <div className="tracker-records-wrap" style={{ marginTop: '4px', paddingTop: '0', borderTop: 'none' }}>
                          <div className="tracker-records-header">
                            <span>Service Breakdown</span>
                            <span>Count</span>
                          </div>
                          {yearServiceStats.otherServices.breakdown.length === 0 ? (
                            <p className="tracker-empty">
                              Change of Directors, Name/Address changes, Status Reports, and other services from {dashboardYear} receipts will count here automatically.
                            </p>
                          ) : (
                            <ul className="tracker-breakdown-list">
                              {yearServiceStats.otherServices.breakdown.map(item => (
                                <li key={item.label} className="tracker-breakdown-row">
                                  <div style={{ display: 'flex', flexDirection: 'column', gap: '2px', minWidth: 0 }}>
                                    <span className="tracker-breakdown-name">{item.label}</span>
                                    <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>
                                      {item.isPostIncorporation ? 'Post-Incorporation' : 'Other Service'}
                                    </span>
                                  </div>
                                  <span className="tracker-breakdown-count">{item.count}</span>
                                </li>
                              ))}
                            </ul>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* CHARTS & INSIGHTS */}
                  <div className="analytics-row">
                    <div className="chart-card">
                      <div className="card-header">
                        <span className="card-title">Monthly Income & Expense Trend ({dashboardYear})</span>
                      </div>
                      <div className="chart-container">
                        <canvas id="incomeTrendChart" />
                      </div>
                    </div>

                    <div className="list-card">
                      <div className="card-header">
                        <span className="card-title">Smart Business Analytics ({dashboardYear})</span>
                      </div>
                      <div className="insights-list">
                        {getAnalyticsInsights().map((insight, idx) => (
                          <div key={idx} className={`insight-item ${insight.type === 'warning' ? 'warning' : insight.type === 'danger' ? 'danger' : ''}`}>
                            <div className="insight-icon">
                              <IconAlert />
                            </div>
                            <div className="insight-text" dangerouslySetInnerHTML={{ __html: insight.text }} />
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>

                  <div className="analytics-row">
                    <div className="chart-card">
                      <div className="card-header">
                        <span className="card-title">Expense Breakdown by Category ({dashboardYear})</span>
                      </div>
                      {Object.keys(yearFinancials.expenseCategories).length === 0 ? (
                        <div className="chart-empty-state">
                          No expenses recorded in {dashboardYear} yet.
                        </div>
                      ) : (
                        <div className="chart-container">
                          <canvas id="expenseBreakdownChart" />
                        </div>
                      )}
                    </div>

                    <div className="list-card">
                      <div className="card-header">
                        <span className="card-title">Account Balances (As of End of {dashboardYear})</span>
                      </div>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', marginTop: '10px' }}>
                        {Object.entries(accountBalances).map(([name, bal]) => {
                          const yearMove = accountYearMovement[name] || 0;
                          return (
                            <div key={name} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '14px', backgroundColor: 'var(--input-bg)', borderRadius: '8px', borderLeft: '3px solid var(--primary-color)' }}>
                              <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
                                <span style={{ fontWeight: '500' }}>{name} Account</span>
                                <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                                  {dashboardYear} net: {yearMove >= 0 ? '+' : ''}{formatMoney(yearMove)}
                                </span>
                              </div>
                              <strong style={{ color: bal >= 0 ? 'var(--primary-color)' : 'var(--accent-red)' }}>{formatMoney(bal)}</strong>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  </div>

                  {/* ARCHIVED YEARS SUMMARY SECTION */}
                  {!isArchivedDashboard && archivedYearSummaries.length > 0 && (
                    <div className="archived-years-section">
                      <div className="card-header" style={{ marginBottom: '14px' }}>
                        <span className="card-title">Archived Sales Dashboards</span>
                        <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>Click any archived year to view full details</span>
                      </div>
                      <div className="archived-years-grid">
                        {archivedYearSummaries.map(summary => (
                          <button
                            key={summary.year}
                            type="button"
                            className="archived-year-card"
                            onClick={() => handleSelectDashboardYear(summary.year)}
                          >
                            <div className="archived-year-card-top">
                              <div>
                                <strong style={{ fontSize: '1.1rem' }}>{summary.year} Sales Archive</strong>
                                <span className="year-status-pill archived" style={{ marginLeft: '8px' }}>Archived</span>
                              </div>
                              <span className="archived-year-cta">View {summary.year} &rarr;</span>
                            </div>
                            <div className="archived-year-metrics">
                              <div>
                                <span className="archived-metric-label">Total Sales</span>
                                <strong className="archived-metric-value revenue">{formatMoney(summary.revenue)}</strong>
                              </div>
                              <div>
                                <span className="archived-metric-label">Expenses</span>
                                <strong className="archived-metric-value expense">{formatMoney(summary.expenses)}</strong>
                              </div>
                              <div>
                                <span className="archived-metric-label">Net Profit</span>
                                <strong className="archived-metric-value profit">{formatMoney(summary.netProfit)}</strong>
                              </div>
                              <div>
                                <span className="archived-metric-label">Receipts / Invoices</span>
                                <strong className="archived-metric-value">{summary.receiptsCount} / {summary.totalInvoicesCount}</strong>
                              </div>
                            </div>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* TAB 2: CLIENTS */}
              {activeTab === 'clients' && (
                <div className="table-card">
                  <div className="table-controls" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}>
                    <h3>Registered Clients</h3>
                    <div style={{ display: 'flex', gap: '8px' }}>
                      {selectedClientIds.length > 0 && (
                        <button className="btn btn-danger btn-sm" onClick={handleBulkDeleteClient}>
                          <IconTrash /> Delete Selected ({selectedClientIds.length})
                        </button>
                      )}
                      <button className="btn btn-primary btn-sm" onClick={() => setIsClientModalOpen(true)}>
                        <IconPlus /> Add Client
                      </button>
                    </div>
                  </div>
                  <div className="table-wrapper">
                    <table>
                      <thead>
                        <tr>
                          <th style={{ width: '40px', textAlign: 'center' }}>
                            <input 
                              type="checkbox"
                              checked={clients.length > 0 && selectedClientIds.length === clients.length}
                              onChange={(e) => {
                                if (e.target.checked) {
                                  setSelectedClientIds(clients.map(c => c.id));
                                } else {
                                  setSelectedClientIds([]);
                                }
                              }}
                              style={{ cursor: 'pointer', width: '16px', height: '16px', accentColor: 'var(--primary-color)' }}
                            />
                          </th>
                          <th>Name</th>
                          <th>Contact</th>
                          <th>Address</th>
                          <th>🎂 Birthday</th>
                          <th>Action</th>
                        </tr>
                      </thead>
                      <tbody>
                        {clients.map(c => (
                          <tr key={c.id} className={selectedClientIds.includes(c.id) ? 'selected-row' : ''}>
                            <td style={{ textAlign: 'center' }}>
                              <input 
                                type="checkbox"
                                checked={selectedClientIds.includes(c.id)}
                                onChange={(e) => {
                                  if (e.target.checked) {
                                    setSelectedClientIds([...selectedClientIds, c.id]);
                                  } else {
                                    setSelectedClientIds(selectedClientIds.filter(id => id !== c.id));
                                  }
                                }}
                                style={{ cursor: 'pointer', width: '16px', height: '16px', accentColor: 'var(--primary-color)' }}
                              />
                            </td>
                            <td>
                              <strong>{c.name}</strong>
                              {c.director_name && (
                                <div style={{ fontSize: '0.76rem', color: 'var(--text-secondary)' }}>Dir: {c.director_name}</div>
                              )}
                              {c.registration_number && (
                                <div style={{ fontSize: '0.72rem', fontFamily: 'monospace', color: 'var(--primary-color)' }}>{c.registration_number}</div>
                              )}
                            </td>
                            <td>
                              <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>{c.email}</div>
                              <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>{c.phone}</div>
                            </td>
                            <td style={{ whiteSpace: 'normal', maxWidth: '180px' }}>{c.address}</td>
                            <td style={{ fontSize: '0.85rem' }}>
                              {c.birthday ? (() => {
                                const [mm, dd] = c.birthday.split('-');
                                const MONTHS = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
                                return <span style={{ color: 'var(--primary-color)', fontWeight: '600' }}>{MONTHS[parseInt(mm)-1]} {parseInt(dd)}</span>;
                              })() : <span style={{ color: 'var(--text-secondary)' }}>—</span>}
                            </td>
                            <td>
                              <button className="btn btn-danger btn-sm" onClick={() => handleDeleteClient(c.id)}>
                                <IconTrash />
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* TAB 2b: SERVICES */}
              {activeTab === 'services' && (
                <div className="table-card">
                  <div className="table-controls" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}>
                    <h3>Service Price-list</h3>
                    <div style={{ display: 'flex', gap: '8px' }}>
                      {selectedServiceIds.length > 0 && (
                        <button className="btn btn-danger btn-sm" onClick={handleBulkDeleteService}>
                          <IconTrash /> Delete Selected ({selectedServiceIds.length})
                        </button>
                      )}
                      <button className="btn btn-primary btn-sm" onClick={() => setIsServiceModalOpen(true)}>
                        <IconPlus /> Add Service
                      </button>
                    </div>
                  </div>
                  <div className="table-wrapper">
                    <table>
                      <thead>
                        <tr>
                          <th style={{ width: '40px', textAlign: 'center' }}>
                            <input 
                              type="checkbox"
                              checked={services.length > 0 && selectedServiceIds.length === services.length}
                              onChange={(e) => {
                                if (e.target.checked) {
                                  setSelectedServiceIds(services.map(s => s.id));
                                } else {
                                  setSelectedServiceIds([]);
                                }
                              }}
                              style={{ cursor: 'pointer', width: '16px', height: '16px', accentColor: 'var(--primary-color)' }}
                            />
                          </th>
                          <th>Service</th>
                          <th>Default Rate</th>
                          <th>Description</th>
                          <th>Action</th>
                        </tr>
                      </thead>
                      <tbody>
                        {services.map(s => (
                          <tr key={s.id} className={selectedServiceIds.includes(s.id) ? 'selected-row' : ''}>
                            <td style={{ textAlign: 'center' }}>
                              <input 
                                type="checkbox"
                                checked={selectedServiceIds.includes(s.id)}
                                onChange={(e) => {
                                  if (e.target.checked) {
                                    setSelectedServiceIds([...selectedServiceIds, s.id]);
                                  } else {
                                    setSelectedServiceIds(selectedServiceIds.filter(id => id !== s.id));
                                  }
                                }}
                                style={{ cursor: 'pointer', width: '16px', height: '16px', accentColor: 'var(--primary-color)' }}
                              />
                            </td>
                            <td><strong>{s.name}</strong></td>
                            <td><strong style={{color: 'var(--primary-color)'}}>{formatMoney(s.price)}</strong></td>
                            <td style={{ whiteSpace: 'normal', maxWidth: '260px' }}>{s.description}</td>
                            <td>
                              <div style={{ display: 'flex', gap: '6px' }}>
                                <button className="btn btn-primary btn-sm" onClick={() => handleEditServiceClick(s)} title="Edit Service">
                                  <IconEdit />
                                </button>
                                <button className="btn btn-danger btn-sm" onClick={() => handleDeleteService(s.id)} title="Delete Service">
                                  <IconTrash />
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* TAB 3: TRANSACTIONS */}
              {activeTab === 'transactions' && (
                <div className="table-card">
                  <div className="table-controls">
                    <div className="search-box">
                      <div className="search-icon"><IconSearch /></div>
                      <input 
                        type="text" 
                        placeholder="Search ledger..." 
                        value={txSearch}
                        onChange={(e) => setTxSearch(e.target.value)}
                      />
                    </div>
                    
                    <div className="filter-box">
                      <select value={txTypeFilter} onChange={(e) => setTxTypeFilter(e.target.value)}>
                        <option value="all">All Types</option>
                        <option value="income">Income Only</option>
                        <option value="expense">Expense Only</option>
                      </select>
                      
                      <select value={txCategoryFilter} onChange={(e) => setTxCategoryFilter(e.target.value)}>
                        <option value="all">All Categories</option>
                        <option value="Service Revenue">Service Revenue</option>
                        <option value="Transport">Transport</option>
                        <option value="Marketing">Marketing</option>
                        <option value="Internet">Internet</option>
                        <option value="Office Supplies">Office Supplies</option>
                      </select>
                    </div>

                    <div style={{ display: 'flex', gap: '8px' }}>
                      {selectedTxIds.length > 0 && (
                        <button className="btn btn-danger" onClick={handleBulkDeleteTx}>
                          <IconTrash /> Delete Selected ({selectedTxIds.length})
                        </button>
                      )}
                      <button className="btn btn-primary" onClick={() => setIsTxModalOpen(true)}>
                        <IconPlus /> Log Transaction
                      </button>
                    </div>
                  </div>

                  <div className="table-wrapper">
                    <table>
                      <thead>
                        <tr>
                          <th style={{ width: '40px', textAlign: 'center' }}>
                            <input 
                              type="checkbox"
                              checked={filteredTransactions.length > 0 && selectedTxIds.length === filteredTransactions.length}
                              onChange={(e) => {
                                if (e.target.checked) {
                                  setSelectedTxIds(filteredTransactions.map(t => t.id));
                                } else {
                                  setSelectedTxIds([]);
                                }
                              }}
                              style={{ cursor: 'pointer', width: '16px', height: '16px', accentColor: 'var(--primary-color)' }}
                            />
                          </th>
                          <th>Date</th>
                          <th>Category</th>
                          <th>Description</th>
                          <th>Account</th>
                          <th>Amount</th>
                          <th>Action</th>
                        </tr>
                      </thead>
                      <tbody>
                        {filteredTransactions.map(t => (
                          <tr key={t.id} className={selectedTxIds.includes(t.id) ? 'selected-row' : ''}>
                            <td style={{ textAlign: 'center' }}>
                              <input 
                                type="checkbox"
                                checked={selectedTxIds.includes(t.id)}
                                onChange={(e) => {
                                  if (e.target.checked) {
                                    setSelectedTxIds([...selectedTxIds, t.id]);
                                  } else {
                                    setSelectedTxIds(selectedTxIds.filter(id => id !== t.id));
                                  }
                                }}
                                style={{ cursor: 'pointer', width: '16px', height: '16px', accentColor: 'var(--primary-color)' }}
                              />
                            </td>
                            <td>{t.date}</td>
                            <td>
                              <span className={`badge ${t.type === 'income' ? 'badge-success' : 'badge-danger'}`}>
                                {t.category}
                              </span>
                            </td>
                            <td style={{ whiteSpace: 'normal', maxWidth: '300px' }}>{t.description}</td>
                            <td>{t.account}</td>
                            <td>
                              <strong style={{ color: t.type === 'income' ? 'var(--primary-color)' : 'var(--accent-red)' }}>
                                {t.type === 'income' ? '+' : '-'}{formatMoney(t.amount)}
                              </strong>
                            </td>
                            <td>
                              <button className="btn btn-danger btn-sm" onClick={() => handleDeleteTx(t.id)}>
                                <IconTrash />
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* TAB 4: INVOICES & RECEIPTS */}
              {activeTab === 'invoices' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '32px' }}>
                  {/* Selected Invoice View Overlay */}
                  {selectedInvoice && (
                    <div className="modal-overlay">
                      <div className="modal-content" style={{ maxWidth: '800px' }}>
                        <div className="modal-header">
                          <span className="modal-title">Invoice Workspace</span>
                          <button className="modal-close" onClick={() => setSelectedInvoice(null)}>×</button>
                        </div>
                        <div className="modal-body" style={{ backgroundColor: '#F8FAFC' }}>
                          <div id="invoice-print-area" className="invoice-print-layout">
                            <div className="print-header">
                              <div className="print-logo-section" style={{ display: 'flex', flexDirection: 'row', gap: '16px', alignItems: 'center' }}>
                                <img src="/logo.jpeg" alt="TCL Logo" style={{ width: '72px', height: '72px', borderRadius: '4px', objectFit: 'cover' }} />
                                <div>
                                  <span className="print-company-name">{settings.companyName || 'Titobiloba Consults Limited'}</span>
                                  <div style={{fontSize: '0.8rem', color: '#64748B'}}>{settings.companyAddress}</div>
                                  <div style={{fontSize: '0.8rem', color: '#64748B'}}>Phone: {settings.companyPhone}</div>
                                </div>
                              </div>
                              <div style={{textAlign: 'right'}}>
                                <h1 className="print-invoice-title" style={{color: '#059669'}}>INVOICE</h1>
                                <div className="print-invoice-num">{selectedInvoice.invoice_number}</div>
                              </div>
                            </div>
                            
                            <div className="print-details-grid">
                              {(() => {
                                const invClient = clients.find(c => c.id === selectedInvoice.client_id);
                                return (
                                  <div>
                                    <h3 style={{fontSize: '0.9rem', color: '#64748B', marginBottom: '8px'}}>BILLED TO:</h3>
                                    <strong>{invClient?.name || 'Valued Client'}</strong>
                                    {invClient?.director_name && <p style={{fontSize: '0.83rem', color: '#334155'}}>Attn / Director: {invClient.director_name}</p>}
                                    {invClient?.registration_number && <p style={{fontSize: '0.83rem', color: '#059669', fontWeight: '600'}}>Reg No: {invClient.registration_number}</p>}
                                    {invClient?.registration_date && <p style={{fontSize: '0.8rem', color: '#64748B'}}>Incorporated: {invClient.registration_date}</p>}
                                    {invClient?.address && <p style={{fontSize: '0.85rem'}}>{invClient.address}</p>}
                                    {invClient?.email && <p style={{fontSize: '0.85rem'}}>{invClient.email}</p>}
                                    {invClient?.phone && <p style={{fontSize: '0.85rem'}}>{invClient.phone}</p>}
                                  </div>
                                );
                              })()}
                              <div>
                                <table className="print-meta-table">
                                  <tbody>
                                    <tr>
                                      <td>Issue Date:</td>
                                      <td>{selectedInvoice.issue_date}</td>
                                    </tr>
                                    <tr>
                                      <td>Due Date:</td>
                                      <td>{selectedInvoice.due_date}</td>
                                    </tr>
                                    <tr>
                                      <td>Status:</td>
                                      <td>
                                        <span style={{ fontWeight: 'bold', color: selectedInvoice.status === 'paid' ? '#059669' : '#EF4444' }}>
                                          {selectedInvoice.status.toUpperCase()}
                                        </span>
                                      </td>
                                    </tr>
                                  </tbody>
                                </table>
                              </div>
                            </div>
                            
                            <table className="print-table">
                              <thead>
                                <tr>
                                  <th>Description</th>
                                  <th style={{textAlign: 'center'}}>Qty</th>
                                  <th style={{textAlign: 'right'}}>Rate</th>
                                  <th style={{textAlign: 'right'}}>Amount</th>
                                </tr>
                              </thead>
                              <tbody>
                                {selectedInvoice.items?.map((item, idx) => (
                                  <tr key={idx}>
                                    <td>{item.description}</td>
                                    <td style={{textAlign: 'center'}}>{item.quantity}</td>
                                    <td style={{textAlign: 'right'}}>{formatMoney(item.unit_price)}</td>
                                    <td style={{textAlign: 'right'}}>{formatMoney(item.amount)}</td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>

                            <div style={{ display: 'flex', justifyContent: 'flex-end', fontSize: '0.9rem' }}>
                              <table className="print-totals-table">
                                <tbody>
                                  <tr>
                                    <td>Subtotal:</td>
                                    <td style={{textAlign: 'right'}}>{formatMoney(selectedInvoice.items?.reduce((sum, item) => sum + Number(item.amount), 0) || 0)}</td>
                                  </tr>
                                  {Number(selectedInvoice.discount) > 0 && (
                                    <tr>
                                      <td>Discount:</td>
                                      <td style={{textAlign: 'right'}}>-{formatMoney(selectedInvoice.discount)}</td>
                                    </tr>
                                  )}
                                  {Number(selectedInvoice.tax) > 0 && (
                                    <tr>
                                      <td>Tax ({selectedInvoice.tax}%):</td>
                                      <td style={{textAlign: 'right'}}>{formatMoney(((selectedInvoice.items?.reduce((sum, item) => sum + Number(item.amount), 0) || 0) - Number(selectedInvoice.discount || 0)) * (Number(selectedInvoice.tax) / 100))}</td>
                                    </tr>
                                  )}
                                  <tr className="grand-total">
                                    <td style={{fontWeight: '700'}}>Grand Total (Billed):</td>
                                    <td style={{textAlign: 'right', fontWeight: '700'}}>{formatMoney(selectedInvoice.total)}</td>
                                  </tr>
                                  <tr style={{ borderBottom: '1px solid #E2E8F0' }}>
                                    <td>Amount Paid:</td>
                                    <td style={{textAlign: 'right', fontWeight: '600', color: '#059669'}}>{formatMoney(selectedInvoice.amount_paid || 0)}</td>
                                  </tr>
                                  <tr style={{ fontWeight: '700' }}>
                                    <td style={{ color: Number(selectedInvoice.total) - Number(selectedInvoice.amount_paid || 0) > 0 ? '#D97706' : '#64748B' }}>Balance Owing:</td>
                                    <td style={{textAlign: 'right', fontWeight: '700', color: Number(selectedInvoice.total) - Number(selectedInvoice.amount_paid || 0) > 0 ? '#D97706' : '#64748B'}}>{formatMoney(Math.max(0, Number(selectedInvoice.total) - Number(selectedInvoice.amount_paid || 0)))}</td>
                                  </tr>
                                </tbody>
                              </table>
                            </div>

                            <div style={{ fontSize: '0.85rem', backgroundColor: '#F8FAFC', padding: '16px', border: '1px solid #E2E8F0', borderRadius: '6px', marginTop: '30px' }}>
                              <strong>Bank details for settlement:</strong>
                              <p>{selectedInvoice.bank_details || settings.bankDetails || 'Access Bank - Titobiloba Consults Ltd - 0123456789'}</p>
                            </div>
                            
                            {selectedInvoice.notes && (
                              <div style={{ fontSize: '0.85rem', marginTop: '16px', color: '#64748B' }}>
                                <strong>Notes:</strong> {selectedInvoice.notes}
                              </div>
                            )}
                          </div>
                        </div>
                        <div className="modal-footer" style={{ backgroundColor: 'var(--panel-bg)' }}>
                          <button className="btn btn-secondary" onClick={() => setSelectedInvoice(null)}>Close</button>
                          <button className="btn btn-secondary" onClick={() => openEditInvoice(selectedInvoice)}>
                            <IconEdit /> Edit Invoice
                          </button>
                          <button className="btn btn-secondary" onClick={() => triggerEmailModal(
                            'invoice-print-area',
                            `Invoice-${selectedInvoice.invoice_number}.pdf`,
                            clients.find(c => c.id === selectedInvoice.client_id)?.email,
                            'Invoice'
                          )}>
                            <IconMail /> Send Email
                          </button>
                          <button className="btn btn-primary" onClick={() => downloadPdf('invoice-print-area', `Invoice-${selectedInvoice.invoice_number}.pdf`)}>
                            <IconDownload /> Download PDF
                          </button>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Selected Receipt View Overlay */}
                  {selectedReceipt && (
                    <div className="modal-overlay">
                      <div className="modal-content" style={{ maxWidth: '800px' }}>
                        <div className="modal-header">
                          <span className="modal-title">Receipt Workspace</span>
                          <button className="modal-close" onClick={() => setSelectedReceipt(null)}>×</button>
                        </div>
                        <div className="modal-body" style={{ backgroundColor: '#F8FAFC' }}>
                          <div id="receipt-print-area" className="invoice-print-layout">
                            <div className="print-header">
                              <div className="print-logo-section" style={{ display: 'flex', flexDirection: 'row', gap: '16px', alignItems: 'center' }}>
                                <img src="/logo.jpeg" alt="TCL Logo" style={{ width: '72px', height: '72px', borderRadius: '4px', objectFit: 'cover' }} />
                                <div>
                                  <span className="print-company-name">{settings.companyName || 'Titobiloba Consults Limited'}</span>
                                  <div style={{fontSize: '0.8rem', color: '#64748B'}}>{settings.companyAddress}</div>
                                  <div style={{fontSize: '0.8rem', color: '#64748B'}}>Phone: {settings.companyPhone}</div>
                                </div>
                              </div>
                              <div>
                                <h1 className="print-invoice-title" style={{color: '#059669'}}>PAYMENT RECEIPT</h1>
                                <div className="print-invoice-num">{selectedReceipt.receipt_number}</div>
                              </div>
                            </div>
                            
                            <div className="print-details-grid">
                              {(() => {
                                const rctClient = clients.find(c => c.id === selectedReceipt.invoice?.client_id);
                                return (
                                  <div>
                                    <h3 style={{fontSize: '0.9rem', color: '#64748B', marginBottom: '8px'}}>RECEIVED FROM:</h3>
                                    <strong>{rctClient?.name || 'Valued Client'}</strong>
                                    {rctClient?.director_name && <p style={{fontSize: '0.83rem', color: '#334155'}}>Director / Contact: {rctClient.director_name}</p>}
                                    {rctClient?.registration_number && <p style={{fontSize: '0.83rem', color: '#059669', fontWeight: '600'}}>Reg No: {rctClient.registration_number}</p>}
                                    {rctClient?.registration_date && <p style={{fontSize: '0.8rem', color: '#64748B'}}>Date of Incorporation: {rctClient.registration_date}</p>}
                                    {rctClient?.address && <p style={{fontSize: '0.85rem'}}>{rctClient.address}</p>}
                                    {rctClient?.email && <p style={{fontSize: '0.85rem'}}>{rctClient.email}</p>}
                                    {rctClient?.phone && <p style={{fontSize: '0.85rem'}}>{rctClient.phone}</p>}
                                  </div>
                                );
                              })()}
                              <div>
                                <table className="print-meta-table">
                                  <tbody>
                                    <tr>
                                      <td>Receipt Date:</td>
                                      <td>{selectedReceipt.payment_date}</td>
                                    </tr>
                                    <tr>
                                      <td>Payment Method:</td>
                                      <td>{selectedReceipt.payment_method}</td>
                                    </tr>
                                    <tr>
                                      <td>Related Invoice:</td>
                                      <td>{selectedReceipt.invoice?.invoice_number}</td>
                                    </tr>
                                    <tr style={{fontWeight: '700'}}>
                                      <td style={{color: '#059669'}}>Amount Settled:</td>
                                      <td style={{color: '#059669'}}>{formatMoney(selectedReceipt.amount)}</td>
                                    </tr>
                                    {selectedReceipt.invoice && (
                                      <tr>
                                        <td>Remaining Balance:</td>
                                        <td style={{fontWeight: '700', color: (Number(selectedReceipt.invoice.total) - Number(selectedReceipt.invoice.amount_paid || 0)) > 0 ? '#D97706' : '#64748B'}}>
                                          {formatMoney(Math.max(0, Number(selectedReceipt.invoice.total) - Number(selectedReceipt.invoice.amount_paid || 0)))}
                                        </td>
                                      </tr>
                                    )}
                                  </tbody>
                                </table>
                              </div>
                            </div>
                            
                            <h3 style={{fontSize: '1rem', borderBottom: '1px solid #E2E8F0', paddingBottom: '6px', marginBottom: '12px'}}>Payment Details</h3>
                            <table className="print-table">
                              <thead>
                                <tr>
                                  <th>Item Description</th>
                                  <th style={{textAlign: 'right'}}>Settled Amount</th>
                                </tr>
                              </thead>
                              <tbody>
                                <tr>
                                  <td>Payment received for Invoice {selectedReceipt.invoice?.invoice_number || 'recorded services'}</td>
                                  <td style={{textAlign: 'right'}}>{formatMoney(selectedReceipt.amount)}</td>
                                </tr>
                              </tbody>
                            </table>

                            <div style={{ textAlign: 'center', marginTop: '40px', borderTop: '1px solid #E2E8F0', paddingTop: '20px', fontSize: '0.85rem', color: '#64748B' }}>
                              <p>This is a system-generated official receipt for services rendered.</p>
                              <strong style={{color: '#059669'}}>Thank you for your patronage!</strong>
                            </div>
                          </div>
                        </div>
                        <div className="modal-footer" style={{ backgroundColor: 'var(--panel-bg)' }}>
                          <button className="btn btn-secondary" onClick={() => setSelectedReceipt(null)}>Close</button>
                          <button className="btn btn-secondary" onClick={() => openEditReceipt(selectedReceipt)}>
                            <IconEdit /> Edit Receipt
                          </button>
                          <button className="btn btn-secondary" onClick={() => triggerEmailModal(
                            'receipt-print-area',
                            `Receipt-${selectedReceipt.receipt_number}.pdf`,
                            clients.find(c => c.id === selectedReceipt.invoice?.client_id)?.email,
                            'Receipt'
                          )}>
                            <IconMail /> Email Receipt
                          </button>
                          <button className="btn btn-primary" onClick={() => downloadPdf('receipt-print-area', `Receipt-${selectedReceipt.receipt_number}.pdf`)}>
                            <IconDownload /> Download PDF
                          </button>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Dual Workspace: Invoice Form Builder & Live A4 Preview */}
                  <div className="table-card" style={{ padding: '24px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px', marginBottom: '20px' }}>
                      <h3 style={{ margin: 0 }}>Create New Invoice</h3>
                      <button type="button" className="btn btn-secondary btn-sm" onClick={handleOpenIndependentReceipt}>
                        <IconPlus /> Create Independent Receipt
                      </button>
                    </div>
                    <div className="invoice-workspace">
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                        <div className="client-mode-toggle">
                          <button
                            type="button"
                            className={`client-mode-btn ${invoiceClientMode === 'existing' ? 'active' : ''}`}
                            onClick={() => setInvoiceClientMode('existing')}
                          >
                            Existing Registered Client
                          </button>
                          <button
                            type="button"
                            className={`client-mode-btn ${invoiceClientMode === 'new' ? 'active' : ''}`}
                            onClick={() => setInvoiceClientMode('new')}
                          >
                            New / External Business
                          </button>
                        </div>

                        {invoiceClientMode === 'existing' ? (
                          <div className="form-row">
                            <div className="form-group">
                              <label>Client</label>
                              <select value={invoiceClient} onChange={(e) => setInvoiceClient(e.target.value)}>
                                <option value="">-- Select Client --</option>
                                {clients.map(c => (
                                  <option key={c.id} value={c.id}>{c.name}{c.registration_number ? ` (${c.registration_number})` : ''}</option>
                                ))}
                              </select>
                            </div>
                            <div className="form-group">
                              <label>Invoice Number</label>
                              <input type="text" value={getNextInvoiceNumber()} disabled />
                            </div>
                          </div>
                        ) : (
                          <>
                            {renderExternalBusinessFields(invoiceNewBusiness, setInvoiceNewBusiness, 'inv-new-biz')}
                            <div className="form-group" style={{ marginBottom: 0 }}>
                              <label>Invoice Number</label>
                              <input type="text" value={getNextInvoiceNumber()} disabled />
                            </div>
                          </>
                        )}

                        <div className="form-row">
                          <div className="form-group">
                            <label>Issue Date</label>
                            <input type="date" value={invoiceIssueDate} onChange={(e) => setInvoiceIssueDate(e.target.value)} />
                          </div>
                          <div className="form-group">
                            <label>Due Date</label>
                            <input type="date" value={invoiceDueDate} onChange={(e) => setInvoiceDueDate(e.target.value)} />
                          </div>
                        </div>

                        {/* Invoice Items Builder */}
                        <div style={{ margin: '12px 0' }}>
                          <label style={{ display: 'block', marginBottom: '8px', fontWeight: '600' }}>Invoice Line Items</label>
                          {invoiceItems.map((item, idx) => {
                            const itemKind = item.item_kind || detectInvoiceItemKind(item, services);
                            const selectValue = item.service_id
                              ? item.service_id
                              : item.item_kind === 'annual_returns'
                                ? '__preset:annual_returns'
                                : item.item_kind === 'new_registration'
                                  ? '__preset:new_registration'
                                  : item.item_kind === 'post_incorp'
                                    ? '__preset:post_incorp'
                                    : '';
                            const showEntitySubtype = itemKind === 'new_registration' || itemKind === 'annual_returns';
                            const showPostIncorpPreset = item.item_kind === 'post_incorp';
                            const priceTable = itemKind === 'annual_returns'
                              ? DEFAULT_SUBTYPE_PRICES.annual_returns
                              : DEFAULT_SUBTYPE_PRICES.new_registration;

                            return (
                            <div key={idx} style={{ marginBottom: '16px' }}>
                              <div className="item-row-grid" style={{ marginBottom: '8px' }}>
                                <div className="form-group">
                                  <label style={{ fontSize: '0.75rem' }}>Select Service</label>
                                  <select value={selectValue} onChange={(e) => handleInvoiceItemChange(idx, 'service_id', e.target.value)}>
                                    <option value="">-- Choose --</option>
                                    <optgroup label="CAC Filings &amp; Post-Incorporation">
                                      <option value="__preset:annual_returns">Annual Returns (BN / Ltd / NGO)</option>
                                      {!services.some(s => s.name === 'CAC Registration') && (
                                        <option value="__preset:new_registration">New Registration (BN / Ltd / NGO)</option>
                                      )}
                                      <option value="__preset:post_incorp">Post-Incorporation Service</option>
                                    </optgroup>
                                    <optgroup label="Saved Services">
                                      {services.map(s => (
                                        <option key={s.id} value={s.id}>{s.name}</option>
                                      ))}
                                    </optgroup>
                                  </select>
                                </div>
                                <div className="form-group">
                                  <label style={{ fontSize: '0.75rem' }}>Description</label>
                                  <input type="text" value={item.description} onChange={(e) => handleInvoiceItemChange(idx, 'description', e.target.value)} />
                                </div>
                                <div className="form-group">
                                  <label style={{ fontSize: '0.75rem' }}>Qty</label>
                                  <input type="number" min="1" value={item.quantity} onChange={(e) => handleInvoiceItemChange(idx, 'quantity', e.target.value === '' ? '' : Number(e.target.value))} />
                                </div>
                                <div className="form-group">
                                  <label style={{ fontSize: '0.75rem' }}>Unit Rate</label>
                                  <input type="number" min="0" value={item.unit_price} onChange={(e) => handleInvoiceItemChange(idx, 'unit_price', e.target.value === '' ? '' : Number(e.target.value))} />
                                </div>
                                <button className="btn btn-danger btn-sm" style={{ marginBottom: '4px' }} onClick={() => removeInvoiceItemRow(idx)}>
                                  ×
                                </button>
                              </div>
                              {showEntitySubtype && (
                                <div className="cac-item-details" style={{ display: 'grid', gridTemplateColumns: '1.2fr 1fr 1fr', gap: '12px', padding: '12px', backgroundColor: 'var(--panel-bg)', borderRadius: '6px', borderLeft: `3px solid ${itemKind === 'annual_returns' ? '#10B981' : '#3B82F6'}`, marginLeft: '12px', marginRight: '40px' }}>
                                  <div className="form-group" style={{ marginBottom: 0 }}>
                                    <label style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
                                      {itemKind === 'annual_returns' ? 'Annual Returns Entity Type' : 'Registration Entity Type'}
                                    </label>
                                    <select value={item.subtype || ''} onChange={(e) => handleInvoiceItemSubtypeChange(idx, e.target.value, itemKind)}>
                                      <option value="">-- Choose Type --</option>
                                      <option value="Business Name">Business Name ({formatMoney(priceTable['Business Name'])})</option>
                                      <option value="Limited Company">Limited Company ({formatMoney(priceTable['Limited Company'])})</option>
                                      <option value="NGO">NGO ({formatMoney(priceTable['NGO'])})</option>
                                    </select>
                                  </div>
                                  <div className="form-group" style={{ marginBottom: 0 }}>
                                    <label style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>Cost Price (₦)</label>
                                    <input type="number" min="0" value={item.cost_price === '' ? '' : item.cost_price} onChange={(e) => handleInvoiceItemChange(idx, 'cost_price', e.target.value === '' ? '' : Number(e.target.value))} />
                                  </div>
                                  <div className="form-group" style={{ marginBottom: 0 }}>
                                    <label style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>Selling Price (₦)</label>
                                    <input type="number" min="0" value={item.unit_price === '' ? '' : item.unit_price} onChange={(e) => handleInvoiceItemChange(idx, 'unit_price', e.target.value === '' ? '' : Number(e.target.value))} />
                                  </div>
                                </div>
                              )}
                              {showPostIncorpPreset && (
                                <div className="cac-item-details" style={{ display: 'grid', gridTemplateColumns: '1.4fr 1fr', gap: '12px', padding: '12px', backgroundColor: 'var(--panel-bg)', borderRadius: '6px', borderLeft: '3px solid #8B5CF6', marginLeft: '12px', marginRight: '40px' }}>
                                  <div className="form-group" style={{ marginBottom: 0 }}>
                                    <label style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>Post-Incorporation Type</label>
                                    <select
                                      value={POST_INCORPORATION_PRESETS.find(p => item.description === `Post-Incorporation: ${p}`) || ''}
                                      onChange={(e) => handleInvoiceItemChange(idx, 'description', e.target.value ? `Post-Incorporation: ${e.target.value}` : '')}
                                    >
                                      <option value="">-- Choose Preset (or edit description) --</option>
                                      {POST_INCORPORATION_PRESETS.map(preset => (
                                        <option key={preset} value={preset}>{preset}</option>
                                      ))}
                                    </select>
                                  </div>
                                  <div className="form-group" style={{ marginBottom: 0 }}>
                                    <label style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>Cost Price (₦)</label>
                                    <input type="number" min="0" value={item.cost_price === '' ? '' : item.cost_price} onChange={(e) => handleInvoiceItemChange(idx, 'cost_price', e.target.value === '' ? '' : Number(e.target.value))} />
                                  </div>
                                </div>
                              )}
                            </div>
                          );
                          })}
                          <button className="btn btn-secondary btn-sm" onClick={addInvoiceItemRow} style={{ marginTop: '8px' }}>
                            <IconPlus /> Add Row
                          </button>
                        </div>

                        <div className="form-row">
                          <div className="form-group">
                            <label>Discount Value (₦)</label>
                            <input type="number" value={invoiceDiscount} onChange={(e) => setInvoiceDiscount(e.target.value === '' ? '' : Number(e.target.value))} />
                          </div>
                          <div className="form-group">
                            <label>Tax rate (%)</label>
                            <input type="number" step="0.1" value={invoiceTax} onChange={(e) => setInvoiceTax(Number(e.target.value))} />
                          </div>
                        </div>

                        <div className="form-row">
                          <div className="form-group">
                            <label>Amount Client Paid (₦)</label>
                            <input type="number" min="0" value={invoiceAmountPaid} onChange={(e) => setInvoiceAmountPaid(e.target.value === '' ? '' : Number(e.target.value))} />
                          </div>
                          <div className="form-group">
                            <label>Balance Outstanding (₦)</label>
                            <input type="text" value={formatMoney(Math.max(0, invoiceTotal - Number(invoiceAmountPaid || 0)))} disabled style={{ backgroundColor: 'var(--panel-bg)', fontWeight: 'bold', color: 'var(--accent-yellow)' }} />
                          </div>
                        </div>

                        <div className="form-group">
                          <label>Notes / Terms</label>
                          <textarea rows="3" placeholder="Payment terms or notes..." value={invoiceNotes} onChange={(e) => setInvoiceNotes(e.target.value)} />
                        </div>

                        <div style={{ display: 'flex', gap: '12px', marginTop: '16px' }}>
                          <button className="btn btn-primary" onClick={() => handleCreateInvoice('unpaid')}>
                            Create Unpaid Invoice
                          </button>
                          <button className="btn btn-secondary" onClick={() => handleCreateInvoice('paid')} style={{ backgroundColor: 'var(--primary-glow)', border: '1px solid var(--primary-color)' }}>
                            Save as Paid Immediately
                          </button>
                        </div>
                      </div>

                      {/* LIVE PREVIEW CONTAINER */}
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                        <h4>Invoice Print Preview</h4>
                        <div id="invoice-preview" className="invoice-preview-container">
                          <div className="print-header">
                            <div className="print-logo-section" style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
                              <img src="/logo.jpeg" alt="TCL Logo" style={{ width: '48px', height: '48px', borderRadius: '4px', objectFit: 'cover' }} />
                              <div>
                                <span className="print-company-name" style={{color: '#059669', fontSize: '1.2rem'}}>{settings.companyName || 'Titobiloba Consults Limited'}</span>
                                <div style={{fontSize: '0.75rem', color: '#64748B'}}>{settings.companyAddress || 'Lekki Phase 1, Lagos'}</div>
                              </div>
                            </div>
                            <div style={{textAlign: 'right'}}>
                              <span style={{fontSize: '1.75rem', fontWeight: '800'}}>INVOICE</span>
                              <div style={{fontWeight: '700', fontSize: '0.9rem'}}>{getNextInvoiceNumber()}</div>
                            </div>
                          </div>

                          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '24px', fontSize: '0.85rem' }}>
                            {(() => {
                              const previewClient = invoiceClientMode === 'new'
                                ? invoiceNewBusiness
                                : clients.find(c => c.id === invoiceClient);
                              return (
                                <div>
                                  <span style={{color: '#64748B', fontWeight: '600'}}>BILLED TO:</span>
                                  <div style={{fontWeight: '700', marginTop: '4px'}}>{previewClient?.name || 'Client / Business Name'}</div>
                                  {previewClient?.director_name && <div>Attn: {previewClient.director_name}</div>}
                                  {previewClient?.registration_number && <div style={{color: '#059669', fontWeight: '600'}}>Reg No: {previewClient.registration_number}</div>}
                                  {previewClient?.registration_date && <div>Inc. Date: {previewClient.registration_date}</div>}
                                  <div>{previewClient?.email}</div>
                                  <div>{previewClient?.phone}</div>
                                  <div>{previewClient?.address}</div>
                                </div>
                              );
                            })()}
                            <div>
                              <table className="print-meta-table">
                                <tbody>
                                  <tr>
                                    <td>Date:</td>
                                    <td>{invoiceIssueDate}</td>
                                  </tr>
                                  <tr>
                                    <td>Due Date:</td>
                                    <td>{invoiceDueDate}</td>
                                  </tr>
                                </tbody>
                              </table>
                            </div>
                          </div>

                          <table className="print-table" style={{ fontSize: '0.85rem' }}>
                            <thead>
                              <tr>
                                <th>Description</th>
                                <th style={{textAlign: 'center'}}>Qty</th>
                                <th style={{textAlign: 'right'}}>Rate</th>
                                <th style={{textAlign: 'right'}}>Amount</th>
                              </tr>
                            </thead>
                            <tbody>
                              {invoiceItems.map((item, idx) => (
                                <tr key={idx}>
                                  <td>{item.description || 'Service description'}</td>
                                  <td style={{textAlign: 'center'}}>{item.quantity}</td>
                                  <td style={{textAlign: 'right'}}>{formatMoney(item.unit_price)}</td>
                                  <td style={{textAlign: 'right'}}>{formatMoney(item.amount)}</td>
                                </tr>
                              ))}
                            </tbody>
                          </table>

                          <div style={{ display: 'flex', justifyContent: 'flex-end', fontSize: '0.85rem' }}>
                            <table className="print-totals-table">
                              <tbody>
                                <tr>
                                  <td>Subtotal:</td>
                                  <td style={{textAlign: 'right'}}>{formatMoney(invoiceSubtotal)}</td>
                                </tr>
                                {invoiceDiscount > 0 && (
                                  <tr>
                                    <td>Discount:</td>
                                    <td style={{textAlign: 'right'}}>-{formatMoney(invoiceDiscount)}</td>
                                  </tr>
                                )}
                                <tr>
                                  <td>Tax ({invoiceTax}%):</td>
                                  <td style={{textAlign: 'right'}}>{formatMoney(invoiceTaxAmount)}</td>
                                </tr>
                                <tr className="grand-total">
                                  <td style={{fontWeight: '700'}}>Grand Total (Billed):</td>
                                  <td style={{textAlign: 'right', fontWeight: '700'}}>{formatMoney(invoiceTotal)}</td>
                                </tr>
                                <tr style={{ borderBottom: '1px solid #E2E8F0' }}>
                                  <td>Amount Paid:</td>
                                  <td style={{textAlign: 'right', fontWeight: '600', color: '#059669'}}>{formatMoney(invoiceAmountPaid)}</td>
                                </tr>
                                <tr style={{ fontWeight: '700' }}>
                                  <td style={{ color: invoiceTotal - invoiceAmountPaid > 0 ? '#D97706' : '#64748B' }}>Balance Owing:</td>
                                  <td style={{textAlign: 'right', fontWeight: '700', color: invoiceTotal - invoiceAmountPaid > 0 ? '#D97706' : '#64748B'}}>{formatMoney(Math.max(0, invoiceTotal - invoiceAmountPaid))}</td>
                                </tr>
                              </tbody>
                            </table>
                          </div>

                          <div style={{ fontSize: '0.75rem', backgroundColor: '#F8FAFC', padding: '12px', border: '1px solid #E2E8F0', borderRadius: '4px', marginTop: '24px' }}>
                            <strong>Bank details for settlement:</strong>
                            <p>{settings.bankDetails || 'Access Bank - Titobiloba Consults Ltd - 0123456789'}</p>
                          </div>
                          
                          {invoiceNotes && (
                            <div style={{ fontSize: '0.75rem', marginTop: '12px', color: '#64748B' }}>
                              <strong>Notes:</strong> {invoiceNotes}
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Invoices List */}
                  <div className="table-card">
                    <div className="table-controls" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <h3>Invoices Ledger</h3>
                      {selectedInvoiceIds.length > 0 && (
                        <button className="btn btn-danger" onClick={handleBulkDeleteInvoice}>
                          <IconTrash /> Delete Selected ({selectedInvoiceIds.length})
                        </button>
                      )}
                    </div>
                    <div className="table-wrapper">
                      <table>
                        <thead>
                          <tr>
                            <th style={{ width: '40px', textAlign: 'center' }}>
                              <input 
                                type="checkbox"
                                checked={invoices.length > 0 && selectedInvoiceIds.length === invoices.length}
                                onChange={(e) => {
                                  if (e.target.checked) {
                                    setSelectedInvoiceIds(invoices.map(inv => inv.id));
                                  } else {
                                    setSelectedInvoiceIds([]);
                                  }
                                }}
                                style={{ cursor: 'pointer', width: '16px', height: '16px', accentColor: 'var(--primary-color)' }}
                              />
                            </th>
                            <th>Invoice #</th>
                            <th>Client</th>
                            <th>Issue Date</th>
                            <th>Due Date</th>
                            <th>Total</th>
                            <th>Status</th>
                            <th>Actions</th>
                          </tr>
                        </thead>
                        <tbody>
                          {invoices.map(inv => (
                            <tr key={inv.id} className={selectedInvoiceIds.includes(inv.id) ? 'selected-row' : ''}>
                              <td style={{ textAlign: 'center' }}>
                                <input 
                                  type="checkbox"
                                  checked={selectedInvoiceIds.includes(inv.id)}
                                  onChange={(e) => {
                                    if (e.target.checked) {
                                      setSelectedInvoiceIds([...selectedInvoiceIds, inv.id]);
                                    } else {
                                      setSelectedInvoiceIds(selectedInvoiceIds.filter(id => id !== inv.id));
                                    }
                                  }}
                                  style={{ cursor: 'pointer', width: '16px', height: '16px', accentColor: 'var(--primary-color)' }}
                                />
                              </td>
                              <td>
                                <button 
                                  className="btn-link" 
                                  style={{ background: 'none', border: 'none', padding: 0, font: 'inherit', cursor: 'pointer', textDecoration: 'underline', color: 'var(--primary-color)', fontWeight: 'bold' }} 
                                  onClick={() => setSelectedInvoice(inv)}
                                >
                                  {inv.invoice_number}
                                </button>
                              </td>
                              <td>{clients.find(c => c.id === inv.client_id)?.name || 'Unknown Client'}</td>
                              <td>{inv.issue_date}</td>
                              <td>{inv.due_date}</td>
                              <td><strong style={{color: 'var(--primary-color)'}}>{formatMoney(inv.total)}</strong></td>
                              <td>
                                <span className={`badge ${inv.status === 'paid' ? 'badge-success' : 'badge-danger'}`}>
                                  {inv.status.toUpperCase()}
                                </span>
                              </td>
                              <td>
                                <div style={{ display: 'flex', gap: '8px' }}>
                                  <button className="btn btn-secondary btn-sm" onClick={() => setSelectedInvoice(inv)} title="View Invoice">
                                    View
                                  </button>
                                  <button className="btn btn-secondary btn-sm" onClick={() => openEditInvoice(inv)} title="Edit Invoice">
                                    <IconEdit /> Edit
                                  </button>
                                  {inv.status === 'unpaid' && (
                                    <button className="btn btn-secondary btn-sm" style={{color: 'var(--accent-yellow)'}} onClick={() => handleOpenEditPayment(inv)} title="Log Payment">
                                      <IconEdit /> Payment
                                    </button>
                                  )}
                                  {inv.status === 'unpaid' && (
                                    <button className="btn btn-secondary btn-sm" style={{color: 'var(--primary-color)'}} onClick={() => handleMarkInvoiceAsPaid(inv.id)} title="Mark as Fully Paid">
                                      <IconCheck /> Full Pay
                                    </button>
                                  )}
                                  {inv.status !== 'paid' && (
                                    <button className="btn btn-secondary btn-sm" onClick={() => handleSendInvoiceReminder(inv)} title="Email payment reminder">
                                      <IconMail /> Remind
                                    </button>
                                  )}
                                  {inv.status === 'paid' && (
                                    <button className="btn btn-secondary btn-sm" onClick={() => setSelectedReceipt({
                                      ...receipts.find(r => r.invoice_id === inv.id),
                                      invoice: inv
                                    })} title="View Receipt">
                                      Receipt
                                    </button>
                                  )}
                                  <button className="btn btn-danger btn-sm" onClick={() => handleDeleteInvoice(inv.id)}>
                                    <IconTrash />
                                  </button>
                                </div>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>

                  <div className="table-card">
                    <div className="table-controls" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}>
                      <h3>Receipts Ledger</h3>
                      <button type="button" className="btn btn-primary btn-sm" onClick={handleOpenIndependentReceipt}>
                        <IconPlus /> Create Independent Receipt
                      </button>
                    </div>
                    <div className="table-wrapper">
                      <table>
                        <thead>
                          <tr>
                            <th>Receipt #</th>
                            <th>Invoice #</th>
                            <th>Client</th>
                            <th>Payment Date</th>
                            <th>Method</th>
                            <th>Amount</th>
                            <th>Actions</th>
                          </tr>
                        </thead>
                        <tbody>
                          {receipts.map(receipt => (
                            <tr key={receipt.id}>
                              <td>{receipt.receipt_number}</td>
                              <td>{receipt.invoice?.invoice_number || 'Invoice record unavailable'}</td>
                              <td>{clients.find(client => client.id === receipt.invoice?.client_id)?.name || '—'}</td>
                              <td>{receipt.payment_date}</td>
                              <td>{receipt.payment_method}</td>
                              <td><strong>{formatMoney(receipt.amount)}</strong></td>
                              <td>
                                <div style={{ display: 'flex', gap: '6px' }}>
                                  <button
                                    className="btn btn-secondary btn-sm"
                                    onClick={() => setSelectedReceipt(receipt)}
                                    title="View receipt"
                                  >
                                    View
                                  </button>
                                  <button
                                    className="btn btn-secondary btn-sm"
                                    onClick={() => openEditReceipt(receipt)}
                                    title="Edit receipt"
                                  >
                                    <IconEdit />
                                  </button>
                                </div>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              )}

              {/* TAB: ANNUAL RETURNS TRACKER */}
              {activeTab === 'annual_returns' && (() => {
                // Filter registered clients based on search, category, and year
                const allRegisteredClients = clients.filter(c => {
                  if (!c.registration_type || !c.annual_returns_due_date) return false;
                  
                  // Category filter
                  if (arCategoryFilter !== 'all') {
                    if (arCategoryFilter === 'NGO' && c.registration_type !== 'NGO') return false;
                    if (arCategoryFilter === 'Business Name' && c.registration_type !== 'Business Name') return false;
                    if (arCategoryFilter === 'Limited Company' && c.registration_type !== 'Limited Company') return false;
                  }

                  // Year filter
                  if (arYearFilter !== 'all') {
                    const regYear = c.registration_date ? String(c.registration_date).split('-')[0] : '';
                    if (regYear !== arYearFilter) return false;
                  }

                  // Search term
                  if (arSearchTerm.trim() !== '') {
                    const term = arSearchTerm.toLowerCase();
                    const matchName = c.name && c.name.toLowerCase().includes(term);
                    const matchPhone = c.phone && c.phone.includes(term);
                    const matchEmail = c.email && c.email.toLowerCase().includes(term);
                    const matchRegNum = c.registration_number && String(c.registration_number).toLowerCase().includes(term);
                    if (!matchName && !matchPhone && !matchEmail && !matchRegNum) return false;
                  }

                  return true;
                });

                const overdueClients = allRegisteredClients.filter(c => {
                  const details = getAnnualReturnDetails(c);
                  return details && details.isOverdue && c.annual_returns_status === 'pending';
                });

                const dueSoonClients = allRegisteredClients.filter(c => {
                  const details = getAnnualReturnDetails(c);
                  if (!details || details.isOverdue || c.annual_returns_status !== 'pending') return false;
                  const due = new Date(c.annual_returns_due_date);
                  const today = new Date();
                  return (due - today) <= 60 * 24 * 60 * 60 * 1000;
                });

                const upcomingCompletedClients = allRegisteredClients.filter(c => {
                  if (!c.registration_type || !c.annual_returns_due_date) return false;
                  if (c.annual_returns_status === 'done') return true;
                  const details = getAnnualReturnDetails(c);
                  if (!details || details.isOverdue) return false;
                  const due = new Date(c.annual_returns_due_date);
                  const today = new Date();
                  return (due - today) > 60 * 24 * 60 * 60 * 1000;
                });

                // Unique list of registration years for dropdown filter
                const availableYears = Array.from(new Set(
                  clients
                    .filter(c => c.registration_date)
                    .map(c => String(c.registration_date).split('-')[0])
                )).sort().reverse();

                return (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
                    {/* Header Controls: Search, Category, Year, & Add Button */}
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '12px', justifyContent: 'space-between', alignItems: 'center' }}>
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '12px', alignItems: 'center', flex: 1 }}>
                        <input
                          type="text"
                          className="form-control"
                          placeholder="🔍 Search company name, RC/BN number, phone, email..."
                          value={arSearchTerm}
                          onChange={(e) => setArSearchTerm(e.target.value)}
                          style={{ minWidth: '280px', flex: 1, padding: '10px 14px', borderRadius: '8px' }}
                        />
                        <select
                          className="form-control"
                          value={arCategoryFilter}
                          onChange={(e) => setArCategoryFilter(e.target.value)}
                          style={{ width: '180px', padding: '10px 14px', borderRadius: '8px' }}
                        >
                          <option value="all">All Categories</option>
                          <option value="NGO">🏛️ NGO</option>
                          <option value="Limited Company">🏢 Limited Company</option>
                          <option value="Business Name">🏪 Business Name</option>
                        </select>
                        <select
                          className="form-control"
                          value={arYearFilter}
                          onChange={(e) => setArYearFilter(e.target.value)}
                          style={{ width: '150px', padding: '10px 14px', borderRadius: '8px' }}
                        >
                          <option value="all">All Reg Years</option>
                          {availableYears.map(yr => (
                            <option key={yr} value={yr}>{yr}</option>
                          ))}
                        </select>
                        {(arSearchTerm || arCategoryFilter !== 'all' || arYearFilter !== 'all') && (
                          <button
                            className="btn btn-secondary btn-sm"
                            onClick={() => { setArSearchTerm(''); setArCategoryFilter('all'); setArYearFilter('all'); }}
                            style={{ padding: '8px 12px' }}
                          >
                            Reset Filters
                          </button>
                        )}
                      </div>
                      <button
                        className="btn btn-primary"
                        id="ar-add-company-btn"
                        onClick={() => { setIsARAddCompanyOpen(true); setArAddMode('new'); }}
                        style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}
                      >
                        <IconPlus /> Add Registered Company
                      </button>
                    </div>

                    {/* Stats Row */}
                    <div className="stats-row">
                      <div className="stat-card outstanding" style={{ borderLeft: '4px solid var(--accent-red)' }}>
                        <div className="stat-header">
                          <span className="stat-title">Overdue Filings</span>
                          <div className="stat-icon" style={{ color: 'var(--accent-red)' }}><IconAlert /></div>
                        </div>
                        <span className="stat-value">{overdueClients.length}</span>
                        <span className="stat-meta">Requires immediate action</span>
                      </div>

                      <div className="stat-card outstanding" style={{ borderLeft: '4px solid var(--accent-yellow)' }}>
                        <div className="stat-header">
                          <span className="stat-title">Due in 60 Days</span>
                          <div className="stat-icon" style={{ color: 'var(--accent-yellow)' }}><IconCalendar /></div>
                        </div>
                        <span className="stat-value">{dueSoonClients.length}</span>
                        <span className="stat-meta">Approaching filing deadline</span>
                      </div>

                      <div className="stat-card profit" style={{ borderLeft: '4px solid var(--primary-color)' }}>
                        <div className="stat-header">
                          <span className="stat-title">Upcoming / Filed</span>
                          <div className="stat-icon" style={{ color: 'var(--primary-color)' }}><IconCheck /></div>
                        </div>
                        <span className="stat-value">{upcomingCompletedClients.length}</span>
                        <span className="stat-meta">Filing cycle completed</span>
                      </div>
                    </div>

                    {/* Sub Tab Navigation */}
                    <div className="table-card" style={{ padding: '0px', borderBottom: 'none' }}>
                      <div style={{ display: 'flex', borderBottom: '1px solid var(--border-color)', backgroundColor: 'var(--panel-bg)', borderRadius: '8px 8px 0 0' }}>
                        <button 
                          style={{ 
                            padding: '16px 24px', 
                            background: 'none', 
                            border: 'none', 
                            borderBottom: arSubTab === 'all' ? '3px solid var(--primary-color)' : 'none', 
                            color: arSubTab === 'all' ? 'var(--primary-color)' : 'var(--text-secondary)',
                            fontWeight: 'bold',
                            cursor: 'pointer'
                          }} 
                          onClick={() => setArSubTab('all')}
                        >
                          All Filings ({allRegisteredClients.length})
                        </button>
                        <button 
                          style={{ 
                            padding: '16px 24px', 
                            background: 'none', 
                            border: 'none', 
                            borderBottom: arSubTab === 'overdue' ? '3px solid var(--accent-red)' : 'none', 
                            color: arSubTab === 'overdue' ? 'var(--accent-red)' : 'var(--text-secondary)',
                            fontWeight: 'bold',
                            cursor: 'pointer'
                          }} 
                          onClick={() => setArSubTab('overdue')}
                        >
                          Overdue ({overdueClients.length})
                        </button>
                        <button 
                          style={{ 
                            padding: '16px 24px', 
                            background: 'none', 
                            border: 'none', 
                            borderBottom: arSubTab === 'due_soon' ? '3px solid var(--accent-yellow)' : 'none', 
                            color: arSubTab === 'due_soon' ? 'var(--accent-yellow)' : 'var(--text-secondary)',
                            fontWeight: 'bold',
                            cursor: 'pointer'
                          }} 
                          onClick={() => setArSubTab('due_soon')}
                        >
                          Due Soon ({dueSoonClients.length})
                        </button>
                        <button 
                          style={{ 
                            padding: '16px 24px', 
                            background: 'none', 
                            border: 'none', 
                            borderBottom: arSubTab === 'upcoming' ? '3px solid var(--primary-color)' : 'none', 
                            color: arSubTab === 'upcoming' ? 'var(--primary-color)' : 'var(--text-secondary)',
                            fontWeight: 'bold',
                            cursor: 'pointer'
                          }} 
                          onClick={() => setArSubTab('upcoming')}
                        >
                          Upcoming & Completed ({upcomingCompletedClients.length})
                        </button>
                      </div>

                      {/* Sub Tab Lists */}
                      <div style={{ padding: '24px' }}>
                        {arSubTab === 'all' && (
                          <div className="table-wrapper">
                            {allRegisteredClients.length === 0 ? (
                              <div style={{ textAlign: 'center', padding: '40px 20px' }}>
                                <p style={{ color: 'var(--text-secondary)', marginBottom: '16px' }}>No registered companies found. Add a company to begin tracking annual returns.</p>
                                <button className="btn btn-primary" onClick={() => { setIsARAddCompanyOpen(true); setArAddMode('new'); }} style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
                                  <IconPlus /> Add Registered Company
                                </button>
                              </div>
                            ) : (
                              <table>
                                <thead>
                                  <tr>
                                    <th>Company / Entity</th>
                                    <th>Registration Number</th>
                                    <th>Type</th>
                                    <th>Reg Date</th>
                                    <th>Next Filing Date</th>
                                    <th>Status</th>
                                    <th>Total Cost</th>
                                    <th>Action</th>
                                  </tr>
                                </thead>
                                <tbody>
                                  {allRegisteredClients.map(c => {
                                    const details = getAnnualReturnDetails(c);
                                    const phone = normalizeNigeriaPhone(c.phone);
                                    const whatsappNumber = getWhatsAppPhoneNumber(c.phone);
                                    let statusBadge = null;
                                    let statusText = '';
                                    if (c.annual_returns_status === 'done') {
                                      statusText = 'Completed';
                                      statusBadge = <span className="badge badge-success" style={{ fontWeight: 'bold' }}>COMPLETED</span>;
                                    } else if (details && details.isOverdue) {
                                      statusText = 'Overdue';
                                      statusBadge = <span className="badge badge-danger" style={{ fontWeight: 'bold' }}>OVERDUE</span>;
                                    } else {
                                      const due = new Date(c.annual_returns_due_date);
                                      const today = new Date();
                                      const isDueSoon = (due - today) <= 60 * 24 * 60 * 60 * 1000;
                                      statusText = isDueSoon ? 'Due Soon' : 'Upcoming';
                                      statusBadge = isDueSoon ? 
                                        <span className="badge" style={{ backgroundColor: 'rgba(245, 158, 11, 0.1)', color: 'var(--accent-yellow)', fontWeight: 'bold' }}>DUE SOON</span> : 
                                        <span className="badge" style={{ backgroundColor: 'rgba(59, 130, 246, 0.1)', color: '#3B82F6', fontWeight: 'bold' }}>UPCOMING</span>;
                                    }

                                    const regNumDisplay = c.registration_number ? c.registration_number : 'NIL / Pending';
                                    const waText = `Hello *${c.name}*,\n\nThis is a friendly reminder from *Titobiloba Consults Limited* regarding the annual returns filing for your entity registered as a *${c.registration_type}* (Reg No: ${regNumDisplay}).\n\n*Next Filing Due Date:* ${c.annual_returns_due_date}\n\n*Payment Breakdown:*\n- Official Filing Cost: ${formatMoney(details?.filingFee || 0)}\n- Professional Service Fee: ${formatMoney(details?.serviceFee || 0)}\n- Penalty Accrued: ${details?.penalty > 0 ? formatMoney(details.penalty) + ' (Overdue)' : 'None'}\n\n*Total Payable:* *${formatMoney(details?.total || 0)}*\n\nTo prevent further penalties or CAC query, please reach out to us to process your annual filing. Thank you!`;

                                    return (
                                      <tr key={c.id}>
                                        <td>
                                          <strong>{c.name}</strong>
                                          {c.director_name && (
                                            <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>Director: {c.director_name}</div>
                                          )}
                                          <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                                            {phone ? <span>📞 {phone}</span> : null}
                                            {c.phone && c.email ? ' | ' : null}
                                            {c.email ? <span>✉️ {c.email}</span> : null}
                                          </div>
                                        </td>
                                        <td>
                                          <strong style={{ fontFamily: 'monospace', color: 'var(--primary-color)' }}>
                                            {c.registration_number || 'NIL / Pending'}
                                          </strong>
                                        </td>
                                        <td>
                                          <span className="badge" style={{ backgroundColor: 'rgba(16, 185, 129, 0.1)', color: 'var(--primary-color)', fontWeight: 'bold' }}>
                                            {c.registration_type}
                                          </span>
                                        </td>
                                        <td>{c.registration_date}</td>
                                        <td>
                                          <strong style={{ color: statusText === 'Overdue' ? 'var(--accent-red)' : statusText === 'Due Soon' ? 'var(--accent-yellow)' : 'inherit' }}>
                                            {c.annual_returns_due_date}
                                          </strong>
                                        </td>
                                        <td>{statusBadge}</td>
                                        <td><strong>{details ? formatMoney(details.total) : '-'}</strong></td>
                                        <td>
                                          {c.annual_returns_status === 'pending' ? (
                                            <div style={{ display: 'flex', gap: '8px' }}>
                                              {whatsappNumber && <a
                                                href={`https://wa.me/${whatsappNumber}?text=${encodeURIComponent(waText)}`}
                                                target="_blank" 
                                                rel="noopener noreferrer" 
                                                className="btn btn-secondary btn-sm"
                                                style={{ backgroundColor: '#25D366', color: 'white', border: 'none', display: 'inline-flex', alignItems: 'center', gap: '4px' }}
                                              >
                                                <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"/></svg>
                                                WhatsApp
                                              </a>}
                                              {c.email && (
                                                <button className="btn btn-secondary btn-sm" onClick={() => handleSendClientEmail(c, 'annual-returns')}>
                                                  <IconMail /> Email
                                                </button>
                                              )}
                                              <button className="btn btn-primary btn-sm" onClick={() => triggerARSyncModal(c)}>
                                                <IconCheck /> Mark Filed
                                              </button>
                                            </div>
                                          ) : (
                                            <span style={{ fontSize: '0.85rem', color: 'var(--primary-color)', fontWeight: 'bold', display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                                              <IconCheck /> Filing Completed
                                            </span>
                                          )}
                                        </td>
                                      </tr>
                                    );
                                  })}
                                </tbody>
                              </table>
                            )}
                          </div>
                        )}

                        {arSubTab === 'overdue' && (
                          <div className="table-wrapper">
                            {overdueClients.length === 0 ? (
                              <p style={{ textAlign: 'center', color: 'var(--text-secondary)', padding: '20px' }}>No overdue filings found! Excellent.</p>
                            ) : (
                              <table>
                                <thead>
                                  <tr>
                                    <th>Company / Entity</th>
                                    <th>Reg Number</th>
                                    <th>Type</th>
                                    <th>Due Date</th>
                                    <th>Filing Fee</th>
                                    <th>Service Fee</th>
                                    <th>Penalty</th>
                                    <th>Total Cost</th>
                                    <th>Action</th>
                                  </tr>
                                </thead>
                                <tbody>
                                  {overdueClients.map(c => {
                                    const details = getAnnualReturnDetails(c);
                                    const phone = normalizeNigeriaPhone(c.phone);
                                    const whatsappNumber = getWhatsAppPhoneNumber(c.phone);
                                    const regNumDisplay = c.registration_number ? c.registration_number : 'NIL / Pending';
                                    const text = `Hello *${c.name}*,\n\nThis is a friendly reminder from *Titobiloba Consults Limited* regarding the annual returns filing for your entity registered as a *${c.registration_type}* (Reg No: ${regNumDisplay}).\n\n*Next Filing Due Date:* ${c.annual_returns_due_date}\n\n*Payment Breakdown:*\n- Official Filing Cost: ${formatMoney(details.filingFee)}\n- Professional Service Fee: ${formatMoney(details.serviceFee)}\n- Penalty Accrued: ${details.penalty > 0 ? formatMoney(details.penalty) + ' (Overdue)' : 'None'}\n\n*Total Payable:* *${formatMoney(details.total)}*\n\nTo prevent further penalties or CAC query, please reach out to us to process your annual filing. Thank you!`;
                                    return (
                                      <tr key={c.id}>
                                        <td>
                                          <strong>{c.name}</strong>
                                          {c.director_name && (
                                            <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>Director: {c.director_name}</div>
                                          )}
                                          <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                                            {phone ? <span>📞 {phone}</span> : null}
                                            {c.phone && c.email ? ' | ' : null}
                                            {c.email ? <span>✉️ {c.email}</span> : null}
                                          </div>
                                        </td>
                                        <td>
                                          <strong style={{ fontFamily: 'monospace', color: 'var(--accent-red)' }}>
                                            {c.registration_number || 'NIL / Pending'}
                                          </strong>
                                        </td>
                                        <td>
                                          <span className="badge" style={{ backgroundColor: 'rgba(239, 68, 68, 0.1)', color: 'var(--accent-red)', fontWeight: 'bold' }}>
                                            {c.registration_type}
                                          </span>
                                        </td>
                                        <td><strong style={{ color: 'var(--accent-red)' }}>{c.annual_returns_due_date}</strong></td>
                                        <td>{formatMoney(details.filingFee)}</td>
                                        <td>{formatMoney(details.serviceFee)}</td>
                                        <td style={{ color: 'var(--accent-red)', fontWeight: 'bold' }}>{formatMoney(details.penalty)}</td>
                                        <td><strong style={{ color: 'var(--accent-red)' }}>{formatMoney(details.total)}</strong></td>
                                        <td>
                                          <div style={{ display: 'flex', gap: '8px' }}>
                                            {whatsappNumber && <a
                                              href={`https://wa.me/${whatsappNumber}?text=${encodeURIComponent(text)}`}
                                              target="_blank" 
                                              rel="noopener noreferrer" 
                                              className="btn btn-secondary btn-sm"
                                              style={{ backgroundColor: '#25D366', color: 'white', border: 'none', display: 'inline-flex', alignItems: 'center', gap: '4px' }}
                                            >
                                              <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"/></svg>
                                              WhatsApp
                                            </a>}
                                            {c.email && (
                                              <button className="btn btn-secondary btn-sm" onClick={() => handleSendClientEmail(c, 'annual-returns')}>
                                                <IconMail /> Email
                                              </button>
                                            )}
                                            <button className="btn btn-primary btn-sm" onClick={() => triggerARSyncModal(c)}>
                                              <IconCheck /> Mark Filed
                                            </button>
                                          </div>
                                        </td>
                                      </tr>
                                    );
                                  })}
                                </tbody>
                              </table>
                            )}
                          </div>
                        )}

                        {arSubTab === 'due_soon' && (
                          <div className="table-wrapper">
                            {dueSoonClients.length === 0 ? (
                              <p style={{ textAlign: 'center', color: 'var(--text-secondary)', padding: '20px' }}>No upcoming filings due soon.</p>
                            ) : (
                              <table>
                                <thead>
                                  <tr>
                                    <th>Company / Entity</th>
                                    <th>Reg Number</th>
                                    <th>Type</th>
                                    <th>Due Date</th>
                                    <th>Filing Fee</th>
                                    <th>Service Fee</th>
                                    <th>Penalty</th>
                                    <th>Total Cost</th>
                                    <th>Action</th>
                                  </tr>
                                </thead>
                                <tbody>
                                  {dueSoonClients.map(c => {
                                    const details = getAnnualReturnDetails(c);
                                    const phone = normalizeNigeriaPhone(c.phone);
                                    const whatsappNumber = getWhatsAppPhoneNumber(c.phone);
                                    const regNumDisplay = c.registration_number ? c.registration_number : 'NIL / Pending';
                                    const text = `Hello *${c.name}*,\n\nThis is a friendly reminder from *Titobiloba Consults Limited* regarding the annual returns filing for your entity registered as a *${c.registration_type}* (Reg No: ${regNumDisplay}).\n\n*Next Filing Due Date:* ${c.annual_returns_due_date}\n\n*Payment Breakdown:*\n- Official Filing Cost: ${formatMoney(details.filingFee)}\n- Professional Service Fee: ${formatMoney(details.serviceFee)}\n- Penalty Accrued: ${details.penalty > 0 ? formatMoney(details.penalty) + ' (Overdue)' : 'None'}\n\n*Total Payable:* *${formatMoney(details.total)}*\n\nTo prevent further penalties or CAC query, please reach out to us to process your annual filing. Thank you!`;
                                    return (
                                      <tr key={c.id}>
                                        <td>
                                          <strong>{c.name}</strong>
                                          {c.director_name && (
                                            <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>Director: {c.director_name}</div>
                                          )}
                                          <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                                            {phone ? <span>📞 {phone}</span> : null}
                                            {c.phone && c.email ? ' | ' : null}
                                            {c.email ? <span>✉️ {c.email}</span> : null}
                                          </div>
                                        </td>
                                        <td>
                                          <strong style={{ fontFamily: 'monospace', color: 'var(--accent-yellow)' }}>
                                            {c.registration_number || 'NIL / Pending'}
                                          </strong>
                                        </td>
                                        <td>
                                          <span className="badge" style={{ backgroundColor: 'rgba(245, 158, 11, 0.1)', color: 'var(--accent-yellow)', fontWeight: 'bold' }}>
                                            {c.registration_type}
                                          </span>
                                        </td>
                                        <td><strong style={{ color: 'var(--accent-yellow)' }}>{c.annual_returns_due_date}</strong></td>
                                        <td>{formatMoney(details.filingFee)}</td>
                                        <td>{formatMoney(details.serviceFee)}</td>
                                        <td>{formatMoney(details.penalty)}</td>
                                        <td><strong style={{ color: 'var(--primary-color)' }}>{formatMoney(details.total)}</strong></td>
                                        <td>
                                          <div style={{ display: 'flex', gap: '8px' }}>
                                            {whatsappNumber && <a
                                              href={`https://wa.me/${whatsappNumber}?text=${encodeURIComponent(text)}`}
                                              target="_blank" 
                                              rel="noopener noreferrer" 
                                              className="btn btn-secondary btn-sm"
                                              style={{ backgroundColor: '#25D366', color: 'white', border: 'none', display: 'inline-flex', alignItems: 'center', gap: '4px' }}
                                            >
                                              <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"/></svg>
                                              WhatsApp
                                            </a>}
                                            {c.email && (
                                              <button className="btn btn-secondary btn-sm" onClick={() => handleSendClientEmail(c, 'annual-returns')}>
                                                <IconMail /> Email
                                              </button>
                                            )}
                                            <button className="btn btn-primary btn-sm" onClick={() => triggerARSyncModal(c)}>
                                              <IconCheck /> Mark Filed
                                            </button>
                                          </div>
                                        </td>
                                      </tr>
                                    );
                                  })}
                                </tbody>
                              </table>
                            )}
                          </div>
                        )}

                        {arSubTab === 'upcoming' && (
                          <div className="table-wrapper">
                            {upcomingCompletedClients.length === 0 ? (
                              <p style={{ textAlign: 'center', color: 'var(--text-secondary)', padding: '20px' }}>No upcoming returns records found.</p>
                            ) : (
                              <table>
                                <thead>
                                  <tr>
                                    <th>Client / Entity</th>
                                    <th>Type</th>
                                    <th>Registration Date</th>
                                    <th>Next Filing Date</th>
                                    <th>Standard Cost</th>
                                    <th>Status</th>
                                  </tr>
                                </thead>
                                <tbody>
                                  {upcomingCompletedClients.map(c => {
                                    const details = getAnnualReturnDetails(c);
                                    return (
                                      <tr key={c.id}>
                                        <td>
                                          <strong>{c.name}</strong>
                                          {c.director_name && (
                                            <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>Director: {c.director_name}</div>
                                          )}
                                          <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>{c.phone}</div>
                                        </td>
                                        <td>
                                          <span className="badge" style={{ backgroundColor: 'rgba(16, 185, 129, 0.1)', color: 'var(--primary-color)', fontWeight: 'bold' }}>
                                            {c.registration_type}
                                          </span>
                                        </td>
                                        <td>{c.registration_date}</td>
                                        <td><strong>{c.annual_returns_due_date}</strong></td>
                                        <td>{formatMoney(details.filingFee + details.serviceFee)}</td>
                                        <td>
                                          <span className={`badge ${c.annual_returns_status === 'done' ? 'badge-success' : 'badge-primary'}`} style={{ textTransform: 'uppercase' }}>
                                            {c.annual_returns_status === 'done' ? 'FILING CYCLE DONE' : 'UPCOMING'}
                                          </span>
                                        </td>
                                      </tr>
                                    );
                                  })}
                                </tbody>
                              </table>
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })()}

              {/* TAB: BIRTHDAYS */}
              {activeTab === 'birthdays' && (() => {
                const months = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
                const todayMonth = today.getMonth() + 1;
                const currentYear = today.getFullYear();
                const entries = [
                  ...birthdayContacts.map(contact => ({
                    id: contact.id,
                    client: clients.find(client => client.id === contact.client_id),
                    client_name: contact.client_name,
                    person_name: contact.person_name,
                    role: contact.role,
                    month: Number(contact.birth_month),
                    year: Number(contact.birth_year),
                    wished: Number(contact.wished_year) === currentYear,
                    phone: contact.phone || contact.client_phone,
                    email: contact.email || contact.client_email,
                    contact,
                    legacy: false,
                  })),
                  ...clients.filter(client => client.birthday && /^\d{2}-\d{2}$/.test(client.birthday)).map(client => {
                    const [month, day] = client.birthday.split('-').map(Number);
                    return {
                      id: `legacy-${client.id}`,
                      client,
                      client_name: client.name,
                      person_name: client.name,
                      role: 'CLIENT',
                      month,
                      day,
                      year: null,
                      wished: client.birthday_wished === true,
                      phone: client.phone,
                      email: client.email,
                      legacy: true,
                    };
                  }),
                ].filter(entry => entry.client && entry.month >= 1 && entry.month <= 12);

                const grouped = {};
                entries.forEach(entry => {
                  const monthIndex = entry.month - 1;
                  if (!grouped[monthIndex]) grouped[monthIndex] = [];
                  grouped[monthIndex].push(entry);
                });
                const sortedMonthKeys = Array.from({ length: 12 }, (_, offset) => (todayMonth - 1 + offset) % 12)
                  .filter(monthIndex => grouped[monthIndex]);
                const thisMonthEntries = entries.filter(entry => entry.month === todayMonth);
                const unwishedThisMonth = thisMonthEntries.filter(entry => !entry.wished);

                return (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
                    <div className="stats-row">
                      <div className="stat-card outstanding" style={{ borderLeft: '4px solid #EC4899' }}>
                        <div className="stat-header">
                          <span className="stat-title">🎂 Birthdays This Month</span>
                          <div className="stat-icon" style={{ color: '#EC4899' }}><IconCake /></div>
                        </div>
                        <span className="stat-value">{thisMonthEntries.length}</span>
                        <span className="stat-meta">{months[todayMonth - 1]}</span>
                      </div>
                      <div className="stat-card outstanding" style={{ borderLeft: '4px solid var(--accent-yellow)' }}>
                        <div className="stat-header">
                          <span className="stat-title">Not Yet Wished</span>
                          <div className="stat-icon" style={{ color: 'var(--accent-yellow)' }}><IconCalendar /></div>
                        </div>
                        <span className="stat-value">{unwishedThisMonth.length}</span>
                        <span className="stat-meta">Birthdays this month</span>
                      </div>
                      <div className="stat-card profit" style={{ borderLeft: '4px solid var(--primary-color)' }}>
                        <div className="stat-header">
                          <span className="stat-title">Total Tracked</span>
                          <div className="stat-icon" style={{ color: 'var(--primary-color)' }}><IconClients /></div>
                        </div>
                        <span className="stat-value">{entries.length}</span>
                        <span className="stat-meta">Registered people with birthdays</span>
                      </div>
                    </div>

                    <form className="table-card" onSubmit={handleAddBirthdayContact} style={{ padding: '20px' }}>
                      <h3 style={{ marginTop: 0 }}>Add a registered person&apos;s birthday</h3>
                      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '12px' }}>
                        <select required value={newBirthdayContact.client_id} onChange={event => setNewBirthdayContact({ ...newBirthdayContact, client_id: event.target.value })}>
                          <option value="">Select business</option>
                          {clients.map(client => <option key={client.id} value={client.id}>{client.name}</option>)}
                        </select>
                        <input required placeholder="Director / proprietor / trustee name" value={newBirthdayContact.person_name} onChange={event => setNewBirthdayContact({ ...newBirthdayContact, person_name: event.target.value })} />
                        <select required value={newBirthdayContact.role} onChange={event => setNewBirthdayContact({ ...newBirthdayContact, role: event.target.value })}>
                          <option value="DIRECTOR">Director</option>
                          <option value="PROPRIETOR">Proprietor</option>
                          <option value="TRUSTEE">Trustee</option>
                          <option value="TRUSTEE_SECRETARY">Trustee secretary</option>
                        </select>
                        <select required value={newBirthdayContact.birth_month} onChange={event => setNewBirthdayContact({ ...newBirthdayContact, birth_month: event.target.value })}>
                          <option value="">Birth month</option>
                          {months.map((month, index) => <option key={month} value={index + 1}>{month}</option>)}
                        </select>
                        <input required type="number" min="1900" max={currentYear} placeholder="Birth year" value={newBirthdayContact.birth_year} onChange={event => setNewBirthdayContact({ ...newBirthdayContact, birth_year: event.target.value })} />
                        <input type="email" placeholder="Contact email (optional)" value={newBirthdayContact.email} onChange={event => setNewBirthdayContact({ ...newBirthdayContact, email: event.target.value })} />
                        <input type="tel" placeholder="Contact phone (optional)" value={newBirthdayContact.phone} onChange={event => setNewBirthdayContact({ ...newBirthdayContact, phone: event.target.value })} />
                        <button className="btn btn-primary" type="submit"><IconPlus /> Add birthday</button>
                      </div>
                      <small style={{ display: 'block', marginTop: '10px', color: 'var(--text-secondary)' }}>Only the birth month and year are needed. The portal calculates the age for birthday wishes during that month.</small>
                    </form>

                    {entries.length === 0 ? (
                      <div className="table-card" style={{ padding: '36px', textAlign: 'center' }}>No birthdays are recorded yet.</div>
                    ) : sortedMonthKeys.map(monthIndex => (
                      <div key={monthIndex} className="table-card" style={{ overflow: 'hidden' }}>
                        <div style={{ padding: '14px 20px', background: monthIndex + 1 === todayMonth ? 'linear-gradient(90deg, rgba(236,72,153,0.15), transparent)' : 'var(--panel-bg)', borderBottom: '1px solid var(--border-color)', display: 'flex', alignItems: 'center', gap: '10px' }}>
                          <IconCake />
                          <strong style={{ fontSize: '1.05rem', color: monthIndex + 1 === todayMonth ? '#EC4899' : 'var(--text-primary)' }}>{months[monthIndex]}</strong>
                          {monthIndex + 1 === todayMonth && <span className="badge" style={{ backgroundColor: '#EC4899', color: '#fff' }}>THIS MONTH</span>}
                          <span style={{ marginLeft: 'auto', color: 'var(--text-secondary)' }}>{grouped[monthIndex].length} birthday{grouped[monthIndex].length === 1 ? '' : 's'}</span>
                        </div>
                        <div className="table-wrapper" style={{ padding: 0 }}>
                          <table>
                            <thead><tr><th>Person</th><th>Business</th><th>Birthday</th><th>Age this year</th><th>Status</th><th>Action</th></tr></thead>
                            <tbody>
                              {[...grouped[monthIndex]].sort((a, b) => a.person_name.localeCompare(b.person_name)).map(entry => {
                                const age = entry.year ? getBirthdayAge(entry.year, currentYear) : null;
                                const phone = entry.phone ? normalizeNigeriaPhone(entry.phone) : '';
                                const whatsappNumber = getWhatsAppPhoneNumber(phone);
                                const greeting = age === null
                                  ? `As you celebrate your birthday this ${months[monthIndex]}, we wish you joy, prosperity and continued success.`
                                  : `As you celebrate your ${formatOrdinal(age)} birthday this ${months[monthIndex]}, we wish you joy, prosperity and continued success.`;
                                const waMessage = `Dear ${entry.person_name}, ${greeting}\n\nThank you for being a valued client.\n\n- Titobiloba Consults Limited`;
                                const isThisMonth = entry.month === todayMonth;

                                return (
                                  <tr key={entry.id}>
                                    <td><strong>{entry.person_name}</strong><div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>{entry.role.replaceAll('_', ' ').toLowerCase()}</div></td>
                                    <td>{entry.client_name}</td>
                                    <td>{months[monthIndex]}{entry.day ? ` ${entry.day}` : ''}{entry.year ? `, ${entry.year}` : ''}</td>
                                    <td>{age === null ? 'Not available' : `Turns ${age}`}</td>
                                    <td>{entry.wished ? <span className="badge badge-success">WISHED THIS YEAR</span> : isThisMonth ? <span className="badge" style={{ backgroundColor: 'rgba(236,72,153,0.1)', color: '#EC4899' }}>THIS MONTH</span> : <span className="badge">UPCOMING</span>}</td>
                                    <td>
                                      <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                                        {isThisMonth && whatsappNumber && <a href={`https://wa.me/${whatsappNumber}?text=${encodeURIComponent(waMessage)}`} target="_blank" rel="noopener noreferrer" className="btn btn-secondary btn-sm" style={{ backgroundColor: '#25D366', color: 'white', border: 'none' }}>WhatsApp</a>}
                                        {isThisMonth && entry.email && <button className="btn btn-secondary btn-sm" onClick={() => handleSendClientEmail(entry.client, 'birthday', entry.legacy ? null : entry.contact, entry.email)}><IconMail /> Email</button>}
                                        {isThisMonth && !entry.wished && <button className="btn btn-primary btn-sm" onClick={() => entry.legacy ? handleMarkBirthdayWished(entry.client) : handleMarkBirthdayContactWished(entry.contact)}><IconCheck /> Wished</button>}
                                        {isThisMonth && entry.wished && entry.legacy && <button className="btn btn-secondary btn-sm" onClick={async () => {
                                          try {
                                            const response = await fetch('/api/clients', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...entry.client, birthday_wished: false }) });
                                            const result = await response.json();
                                            if (!response.ok) throw new Error(result.error || 'Unable to reset birthday status.');
                                            await fetchData();
                                          } catch (error) {
                                            console.error('Unable to reset birthday status:', error);
                                            alert(error.message || 'Unable to reset birthday status.');
                                          }
                                        }}>↩ Reset</button>}
                                        {!entry.legacy && <button className="btn btn-secondary btn-sm" onClick={() => handleDeleteBirthdayContact(entry.contact)} title="Remove this birthday">Remove</button>}
                                      </div>
                                    </td>
                                  </tr>
                                );
                              })}
                            </tbody>
                          </table>
                        </div>
                      </div>
                    ))}
                  </div>
                );
              })()}

              {/* TAB 5: MONTHLY REPORTS */}
              {activeTab === 'reports' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
                  {/* Toggle Report Type */}
                  <div className="report-filter-bar" style={{ padding: '16px' }}>
                    <div style={{ display: 'flex', gap: '12px' }}>
                      <button 
                        className={`btn ${reportType === 'monthly' ? 'btn-primary' : 'btn-secondary'}`}
                        onClick={() => setReportType('monthly')}
                      >
                        Monthly Business Performance
                      </button>
                      <button 
                        className={`btn ${reportType === 'robust' ? 'btn-primary' : 'btn-secondary'}`}
                        onClick={() => setReportType('robust')}
                      >
                        Robust Business Financial Pack
                      </button>
                    </div>
                  </div>

                  {reportType === 'monthly' ? (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
                      <div className="table-card" style={{ padding: '24px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '16px', flexWrap: 'wrap' }}>
                          <div className="form-group" style={{ marginBottom: 0 }}>
                            <label>Select Calendar Month</label>
                            <input 
                              type="month" 
                              value={reportMonth} 
                              onChange={(e) => setReportMonth(e.target.value)} 
                              style={{ maxWidth: '240px' }}
                            />
                          </div>
                          <div style={{ display: 'flex', gap: '8px', marginTop: '24px', flexWrap: 'wrap' }}>
                            <button className="btn btn-primary" onClick={() => downloadPdf('monthly-report-print', `TCL-Business-Performance-Report-${reportMonth}.pdf`)}>
                              <IconDownload /> Download PDF Report
                            </button>
                            <button className="btn btn-secondary" onClick={() => triggerEmailModal(
                              'monthly-report-print',
                              `TCL-Report-${reportMonth}.pdf`,
                              settings.senderEmail || '',
                              'Report'
                            )}>
                              <IconMail /> Email Report
                            </button>
                          </div>
                        </div>
                      </div>

                      {/* PRINT PERFORMANCE REPORT TEMPLATE */}
                      <div className="table-card" style={{ padding: '40px', backgroundColor: '#FFFFFF', border: '1px solid #E2E8F0' }}>
                        <div id="monthly-report-print" className="report-print-layout">
                          <div className="report-title-section" style={{ display: 'flex', flexDirection: 'row', gap: '16px', alignItems: 'center', marginBottom: '24px' }}>
                            <img src="/logo.jpeg" alt="TCL Logo" style={{ width: '72px', height: '72px', borderRadius: '4px', objectFit: 'cover' }} />
                            <div>
                              <h1 style={{ color: '#059669', fontSize: '1.75rem', fontWeight: '800', margin: 0 }}>{settings.companyName || 'Titobiloba Consults Limited'}</h1>
                              <p style={{ fontSize: '0.85rem', color: '#64748B', margin: '4px 0 0 0' }}>
                                {settings.companyAddress || '78, Aina Road, Agiliti, Mile 12, Kosofe, Lagos State, Nigeria.'} | Phone: {settings.companyPhone || '2347012660971'}
                              </p>
                            </div>
                          </div>
                          <h2 style={{ fontSize: '1.25rem', fontWeight: '700', marginTop: '12px', letterSpacing: '-0.5px' }}>
                            MONTHLY BUSINESS PERFORMANCE REPORT
                          </h2>
                          <strong style={{ color: '#059669', fontSize: '1rem' }}>{reportData.monthName} {reportData.year}</strong>

                          <div className="report-grid-summary">
                            <div className="report-summary-box">
                              <h4 style={{color: '#64748B'}}>Total Monthly Revenue</h4>
                              <p style={{ color: '#059669' }}>{formatMoney(reportData.revenue)}</p>
                            </div>
                            <div className="report-summary-box">
                              <h4 style={{color: '#64748B'}}>Total Monthly Expenses</h4>
                              <p style={{ color: '#DC2626' }}>{formatMoney(reportData.expenses)}</p>
                            </div>
                            <div className="report-summary-box">
                              <h4 style={{color: '#64748B'}}>Net Operational Profit</h4>
                              <p style={{ color: reportData.profit >= 0 ? '#059669' : '#DC2626' }}>{formatMoney(reportData.profit)}</p>
                            </div>
                          </div>

                          <div className="report-section-title">Income Statement Summary</div>
                          <table className="print-table" style={{ fontSize: '0.85rem' }}>
                            <thead>
                              <tr>
                                <th>Revenue Source / Service rendered</th>
                                <th style={{ textAlign: 'right' }}>Month Total (NGN)</th>
                              </tr>
                            </thead>
                            <tbody>
                              {reportData.services.length > 0 ? (
                                reportData.services.map(([name, val]) => (
                                  <tr key={name}>
                                    <td>{name}</td>
                                    <td style={{ textAlign: 'right', fontWeight: '600' }}>{formatMoney(val)}</td>
                                  </tr>
                                ))
                              ) : (
                                <tr>
                                  <td colSpan="2" style={{ textAlign: 'center', color: '#94A3B8' }}>No revenue recorded in this month.</td>
                                </tr>
                              )}
                              <tr style={{ fontWeight: '750', backgroundColor: '#F8FAFC' }}>
                                <td>GROSS OPERATING REVENUE</td>
                                <td style={{ textAlign: 'right', color: '#059669' }}>{formatMoney(reportData.revenue)}</td>
                              </tr>
                            </tbody>
                          </table>

                          <div className="report-section-title">Operational Expense Ledger</div>
                          <table className="print-table" style={{ fontSize: '0.85rem' }}>
                            <thead>
                              <tr>
                                <th>Expense Category</th>
                                <th style={{ textAlign: 'right' }}>Month Total (NGN)</th>
                              </tr>
                            </thead>
                            <tbody>
                              {reportData.expensesCats.length > 0 ? (
                                reportData.expensesCats.map(([name, val]) => (
                                  <tr key={name}>
                                    <td>{name}</td>
                                    <td style={{ textAlign: 'right', fontWeight: '600', color: '#DC2626' }}>{formatMoney(val)}</td>
                                  </tr>
                                ))
                              ) : (
                                <tr>
                                  <td colSpan="2" style={{ textAlign: 'center', color: '#94A3B8' }}>No expenses logged in this month.</td>
                                </tr>
                              )}
                              <tr style={{ fontWeight: '750', backgroundColor: '#F8FAFC' }}>
                                <td>TOTAL OPERATIONAL EXPENSES</td>
                                <td style={{ textAlign: 'right', color: '#DC2626' }}>{formatMoney(reportData.expenses)}</td>
                              </tr>
                            </tbody>
                          </table>

                          <div className="report-section-title">Cash Flow & Outstanding Position</div>
                          <table className="print-table" style={{ fontSize: '0.85rem' }}>
                            <tbody>
                              <tr>
                                <td>Net Earnings (Pre-Tax profit margin: {reportData.revenue > 0 ? ((reportData.profit / reportData.revenue) * 100).toFixed(0) : 0}%)</td>
                                <td style={{ textAlign: 'right', fontWeight: '700' }}>{formatMoney(reportData.profit)}</td>
                              </tr>
                              <tr>
                                <td>Invoices generated this Month</td>
                                <td style={{ textAlign: 'right' }}>{reportData.invoicesCount} Invoices</td>
                              </tr>
                              <tr style={{ fontWeight: '650' }}>
                                <td>Uncollected revenue outstanding from this month</td>
                                <td style={{ textAlign: 'right', color: '#D97706' }}>{formatMoney(reportData.outstanding)}</td>
                              </tr>
                            </tbody>
                          </table>

                          <div style={{ marginTop: '50px', fontSize: '0.8rem', color: '#64748B', borderTop: '1px solid #E2E8F0', paddingTop: '20px' }}>
                            <p><strong>Verification Endorsement:</strong></p>
                            <p style={{ marginTop: '4px' }}>This performance report details actual accounting records maintained locally or securely synced. It is compiled to meet the standards required for small business grants, bank loans, and audit validation.</p>
                            <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '30px' }}>
                              <div>
                                <div style={{ width: '150px', borderBottom: '1px solid #000', height: '30px' }}></div>
                                <p style={{ marginTop: '4px' }}>Titobiloba Consults Finance Office</p>
                              </div>
                              <div style={{ textAlign: 'right' }}>
                                <p>Date Generated: {new Date().toISOString().split('T')[0]}</p>
                                <p>System Ref: TCL-{reportMonth}-{Math.round(totalRevenue).toString(36).toUpperCase()}</p>
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  ) : (
                    /* ROBUST FINANCIAL REPORTS VIEW */
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
                      <div className="report-filter-bar">
                        <div style={{ display: 'flex', alignItems: 'center', gap: '16px', flexWrap: 'wrap' }}>
                          <div className="form-group" style={{ marginBottom: 0 }}>
                            <label>Report Period</label>
                            <select 
                              value={robustPeriod} 
                              onChange={(e) => setRobustPeriod(e.target.value)}
                              style={{ minWidth: '180px' }}
                            >
                              {reportYears.map(year => <option key={year} value={year}>Year {year}</option>)}
                              <option value="custom">Custom Date Range</option>
                            </select>
                          </div>
                          {robustPeriod === 'custom' && (
                            <>
                              <div className="form-group" style={{ marginBottom: 0 }}>
                                <label>Start Date</label>
                                <input type="date" value={robustStart} onChange={(e) => setRobustStart(e.target.value)} />
                              </div>
                              <div className="form-group" style={{ marginBottom: 0 }}>
                                <label>End Date</label>
                                <input type="date" value={robustEnd} onChange={(e) => setRobustEnd(e.target.value)} />
                              </div>
                            </>
                          )}
                          <button className="btn btn-primary" onClick={fetchRobustStatements} style={{ marginTop: '24px' }}>
                            Generate Statement
                          </button>
                        </div>
                        
                        {robustData && (
                          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                            <button className="btn btn-primary" onClick={() => downloadPdf('robust-financial-pack-print', `TCL-Business-Financial-Statements-${robustPeriod}.pdf`)}>
                              <IconDownload /> Download Complete Statement Pack
                            </button>
                            <button className="btn btn-secondary" onClick={() => triggerEmailModal(
                              'robust-financial-pack-print',
                              `TCL-Financial-Statements-${robustPeriod}.pdf`,
                              settings.senderEmail || '',
                              'Financial Statements Pack'
                            )}>
                              <IconMail /> Email Statement Pack
                            </button>
                          </div>
                        )}
                      </div>

                      {robustLoading ? (
                        <div className="table-card" style={{ padding: '60px', textAlign: 'center', color: 'var(--primary-color)', fontWeight: '600' }}>
                          <div className="spinner" style={{ margin: '0 auto 16px auto' }}></div>
                          Calculating robust ledger records, depreciation schedules, and trial balances...
                        </div>
                      ) : !robustData ? (
                        <div className="table-card" style={{ padding: '40px', textAlign: 'center', color: 'var(--text-secondary)' }}>
                          Select a period above and click &quot;Generate Statement&quot; to load reporting schedules.
                        </div>
                      ) : (
                        <div className="statement-layout">
                          {/* Sidebar Selector */}
                          <div className="statement-sidebar">
                            <strong style={{ fontSize: '0.75rem', color: 'var(--text-muted)', paddingLeft: '14px', textTransform: 'uppercase', marginBottom: '8px', display: 'block' }}>Primary Statements</strong>
                            <button className={`statement-sidebar-item ${robustSubTab === 'pl' ? 'active' : ''}`} onClick={() => setRobustSubTab('pl')}>
                              1. Profit & Loss Statement
                            </button>
                            <button className={`statement-sidebar-item ${robustSubTab === 'bs' ? 'active' : ''}`} onClick={() => setRobustSubTab('bs')}>
                              2. Financial Position (Balance Sheet)
                            </button>
                            <button className={`statement-sidebar-item ${robustSubTab === 'cf' ? 'active' : ''}`} onClick={() => setRobustSubTab('cf')}>
                              3. Cash Flow Statement
                            </button>
                            <button className={`statement-sidebar-item ${robustSubTab === 'notes' ? 'active' : ''}`} onClick={() => setRobustSubTab('notes')}>
                              4. Notes to Financial Statements
                            </button>
                            
                            <strong style={{ fontSize: '0.75rem', color: 'var(--text-muted)', paddingLeft: '14px', textTransform: 'uppercase', margin: '14px 0 8px 0', display: 'block' }}>Asset & Valuation Schedules</strong>
                            <button className={`statement-sidebar-item ${robustSubTab === 'fa' ? 'active' : ''}`} onClick={() => setRobustSubTab('fa')}>
                              5. Fixed Asset Schedule
                            </button>
                            <button className={`statement-sidebar-item ${robustSubTab === 'dep' ? 'active' : ''}`} onClick={() => setRobustSubTab('dep')}>
                              6. Depreciation Schedule
                            </button>
                            
                            <strong style={{ fontSize: '0.75rem', color: 'var(--text-muted)', paddingLeft: '14px', textTransform: 'uppercase', margin: '14px 0 8px 0', display: 'block' }}>Accountant Working Records</strong>
                            <button className={`statement-sidebar-item ${robustSubTab === 'tb' ? 'active' : ''}`} onClick={() => setRobustSubTab('tb')}>
                              7. Trial Balance
                            </button>
                            <button className={`statement-sidebar-item ${robustSubTab === 'gl' ? 'active' : ''}`} onClick={() => setRobustSubTab('gl')}>
                              8. General Ledger Accounts
                            </button>
                            <button className={`statement-sidebar-item ${robustSubTab === 'coa' ? 'active' : ''}`} onClick={() => setRobustSubTab('coa')}>
                              9. Chart of Accounts Index
                            </button>
                            <button className={`statement-sidebar-item ${robustSubTab === 'wp' ? 'active' : ''}`} onClick={() => setRobustSubTab('wp')}>
                              10. Accountant&apos;s Working Papers
                            </button>
                          </div>

                          {/* Render selected statement view in white-paper formal design */}
                          <div className="statement-content-area" style={{ backgroundColor: '#131B2A' }}>
                            <div className="statement-paper">
                              {/* Corporate Header */}
                              <div style={{ display: 'flex', flexDirection: 'row', gap: '16px', alignItems: 'center', marginBottom: '24px' }}>
                                <img src="/logo.jpeg" alt="TCL Logo" style={{ width: '64px', height: '64px', borderRadius: '4px', objectFit: 'cover' }} />
                                <div>
                                  <h2 style={{ fontSize: '1.25rem', fontWeight: '800', color: '#0F172A', margin: 0 }}>{settings.companyName || 'Titobiloba Consults Limited'}</h2>
                                  <p style={{ fontSize: '0.75rem', color: '#475569', margin: '2px 0 0 0' }}>
                                    {settings.companyAddress || '78, Aina Road, Agiliti, Mile 12, Kosofe, Lagos State, Nigeria.'}
                                  </p>
                                </div>
                              </div>

                              {robustSubTab === 'pl' && (
                                <div>
                                  <div className="statement-header-title">Statement of Profit or Loss</div>
                                  <div className="statement-subtitle">For the Period: {robustData.periodName} (Reporting Currency: NGN)</div>
                                  <table className="statement-table">
                                    <thead>
                                      <tr>
                                        <th>Account / Narrative Description</th>
                                        <th className="text-right">Balance (NGN)</th>
                                      </tr>
                                    </thead>
                                    <tbody>
                                      <tr><td className="font-bold">Gross Service Revenue</td><td className="text-right font-bold"></td></tr>
                                      <tr><td style={{ paddingLeft: '24px' }}>Client Professional Service Fees</td><td className="text-right text-green">{formatMoney(robustData.profitAndLoss.revenue)}</td></tr>
                                      <tr className="subtotal-row"><td>Gross Service Revenues</td><td className="text-right text-green">{formatMoney(robustData.profitAndLoss.revenue)}</td></tr>
                                      
                                      <tr><td className="font-bold" style={{ paddingTop: '16px' }}>Direct Operations Cost</td><td className="text-right font-bold"></td></tr>
                                      <tr><td style={{ paddingLeft: '24px' }}>Registry Statutory filing & stamp duties</td><td className="text-right text-red">({formatMoney(robustData.profitAndLoss.costOfSales)})</td></tr>
                                      <tr className="subtotal-row"><td>Total Cost of Sales</td><td className="text-right text-red">({formatMoney(robustData.profitAndLoss.costOfSales)})</td></tr>
                                      
                                      <tr className="subtotal-row" style={{ backgroundColor: '#F8FAFC' }}>
                                        <td className="font-bold">GROSS TRADING PROFIT</td>
                                        <td className="text-right font-bold text-green">{formatMoney(robustData.profitAndLoss.grossProfit)}</td>
                                      </tr>
                                      
                                      <tr><td className="font-bold" style={{ paddingTop: '16px' }}>Operating Expenses (OPEX)</td><td className="text-right font-bold"></td></tr>
                                      {robustData.profitAndLoss.opex.map(e => (
                                        <tr key={e.category}>
                                          <td style={{ paddingLeft: '24px' }}>{e.category}</td>
                                          <td className="text-right text-red">{formatMoney(e.amount)}</td>
                                        </tr>
                                      ))}
                                      <tr>
                                        <td style={{ paddingLeft: '24px' }}>Depreciation Charge (Non-Current assets)</td>
                                        <td className="text-right text-red">{formatMoney(robustData.profitAndLoss.depreciation)}</td>
                                      </tr>
                                      <tr className="subtotal-row"><td>Total Operating Expenses</td><td className="text-right text-red">({formatMoney(robustData.profitAndLoss.totalExpenses)})</td></tr>
                                      
                                      <tr className="total-row">
                                        <td className="font-bold">NET RETAINED PROFIT / (LOSS) PRE-TAX</td>
                                        <td className={`text-right font-bold ${robustData.profitAndLoss.netProfit >= 0 ? 'text-green' : 'text-red'}`}>
                                          {formatMoney(robustData.profitAndLoss.netProfit)}
                                        </td>
                                      </tr>
                                    </tbody>
                                  </table>
                                </div>
                              )}

                              {robustSubTab === 'bs' && (
                                <div>
                                  <div className="statement-header-title">Statement of Financial Position</div>
                                  <div className="statement-subtitle">As at Date: {robustData.endDate} (Reporting Currency: NGN)</div>
                                  <table className="statement-table">
                                    <thead>
                                      <tr>
                                        <th>Asset Class / Capital Liability Description</th>
                                        <th className="text-right">Cost (NGN)</th>
                                        <th className="text-right">Depreciation</th>
                                        <th className="text-right">Net Value (NGN)</th>
                                      </tr>
                                    </thead>
                                    <tbody>
                                      <tr><td className="font-bold" colSpan="4">Non-Current Assets</td></tr>
                                      <tr>
                                        <td style={{ paddingLeft: '24px' }}>Property, Plant, and Equipment (Schedule 5)</td>
                                        <td className="text-right">{formatMoney(robustData.balanceSheet.fixedAssetsCost)}</td>
                                        <td className="text-right">({formatMoney(robustData.balanceSheet.accumulatedDepreciation)})</td>
                                        <td className="text-right font-bold">{formatMoney(robustData.balanceSheet.nbv)}</td>
                                      </tr>
                                      <tr className="subtotal-row">
                                        <td colSpan="3">Total Non-Current Assets</td>
                                        <td className="text-right">{formatMoney(robustData.balanceSheet.nbv)}</td>
                                      </tr>

                                      <tr><td className="font-bold" style={{ paddingTop: '16px' }} colSpan="4">Current Assets</td></tr>
                                      <tr>
                                        <td style={{ paddingLeft: '24px' }} colSpan="3">Cash and Cash Equivalents (Sterling/Access bank)</td>
                                        <td className="text-right">{formatMoney(robustData.balanceSheet.cashAndBank)}</td>
                                      </tr>
                                      <tr className="subtotal-row">
                                        <td colSpan="3">Total Current Assets</td>
                                        <td className="text-right">{formatMoney(robustData.balanceSheet.cashAndBank)}</td>
                                      </tr>

                                      <tr className="total-row">
                                        <td colSpan="3">TOTAL NET EMPLOYED ASSETS</td>
                                        <td className="text-right font-bold">{formatMoney(robustData.balanceSheet.totalAssets)}</td>
                                      </tr>

                                      <tr><td className="font-bold" style={{ paddingTop: '24px' }} colSpan="4">Equity & Reserves</td></tr>
                                      <tr>
                                        <td style={{ paddingLeft: '24px' }} colSpan="3">Share Capital Seed</td>
                                        <td className="text-right">{formatMoney(robustData.balanceSheet.shareCapital)}</td>
                                      </tr>
                                      <tr>
                                        <td style={{ paddingLeft: '24px' }} colSpan="3">Retained Earnings Reserve</td>
                                        <td className="text-right">{formatMoney(robustData.balanceSheet.retainedEarnings)}</td>
                                      </tr>
                                      <tr className="total-row">
                                        <td colSpan="3">TOTAL SHAREHOLDERS EQUITY & CAPITAL FUNDS</td>
                                        <td className="text-right font-bold">{formatMoney(robustData.balanceSheet.totalEquity)}</td>
                                      </tr>
                                    </tbody>
                                  </table>
                                  {robustData.balanceSheet.isBalanced ? (
                                    <div style={{ color: '#059669', fontSize: '0.8rem', fontWeight: '600', display: 'flex', alignItems: 'center', gap: '6px', justifyContent: 'flex-end' }}>
                                      <IconCheck /> Balanced sheet successfully verified.
                                    </div>
                                  ) : (
                                    <div style={{ color: '#DC2626', fontSize: '0.8rem', fontWeight: '600', display: 'flex', alignItems: 'center', gap: '6px', justifyContent: 'flex-end' }}>
                                      <IconAlert /> Audit alert: imbalance detected in net assets reconciliation.
                                    </div>
                                  )}
                                </div>
                              )}

                              {robustSubTab === 'cf' && (
                                <div>
                                  <div className="statement-header-title">Statement of Cash Flows</div>
                                  <div className="statement-subtitle">For the Period: {robustData.periodName} (Reporting Currency: NGN)</div>
                                  <table className="statement-table">
                                    <thead>
                                      <tr>
                                        <th>Cash Flow Activity Summary</th>
                                        <th className="text-right">Balance (NGN)</th>
                                      </tr>
                                    </thead>
                                    <tbody>
                                      <tr><td className="font-bold">Cash Flow from Operating Activities</td><td className="text-right"></td></tr>
                                      <tr><td style={{ paddingLeft: '24px' }}>Net Operational Retained Profit</td><td className="text-right">{formatMoney(robustData.cashFlow.operating.netProfit)}</td></tr>
                                      <tr><td style={{ paddingLeft: '24px' }}>Adjustment for Non-Cash Depreciation</td><td className="text-right">{formatMoney(robustData.cashFlow.operating.depreciation)}</td></tr>
                                      <tr className="subtotal-row"><td>Net Cash Generated from Operations</td><td className="text-right">{formatMoney(robustData.cashFlow.operating.netOperating)}</td></tr>

                                      <tr><td className="font-bold" style={{ paddingTop: '16px' }}>Cash Flow from Investing Activities</td><td className="text-right"></td></tr>
                                      <tr><td style={{ paddingLeft: '24px' }}>Acquisition of Fixed Assets (Capital Additions)</td><td className="text-right">{formatMoney(robustData.cashFlow.investing.purchaseOfAssets)}</td></tr>
                                      <tr className="subtotal-row"><td>Net Cash Used in Investing Activities</td><td className="text-right">{formatMoney(robustData.cashFlow.investing.purchaseOfAssets)}</td></tr>

                                      <tr><td className="font-bold" style={{ paddingTop: '16px' }}>Cash Flow from Financing Activities</td><td className="text-right"></td></tr>
                                      <tr><td style={{ paddingLeft: '24px' }}>Drawings / Capital Injections</td><td className="text-right">{formatMoney(robustData.cashFlow.financing.netFinancing)}</td></tr>
                                      <tr className="subtotal-row"><td>Net Cash from Financing Activities</td><td className="text-right">{formatMoney(robustData.cashFlow.financing.netFinancing)}</td></tr>

                                      <tr className="subtotal-row" style={{ backgroundColor: '#F8FAFC' }}>
                                        <td className="font-bold" style={{ paddingTop: '16px' }}>NET CONSOLIDATED INCREASE IN CASH</td>
                                        <td className="text-right font-bold">{formatMoney(robustData.cashFlow.netIncreaseInCash)}</td>
                                      </tr>

                                      <tr>
                                        <td>Cash and bank equivalents at beginning of period</td>
                                        <td className="text-right">{formatMoney(robustData.cashFlow.openingCash)}</td>
                                      </tr>
                                      <tr className="total-row">
                                        <td>CASH AND BANK BALANCE AT END OF PERIOD</td>
                                        <td className="text-right font-bold">{formatMoney(robustData.cashFlow.closingCash)}</td>
                                      </tr>
                                    </tbody>
                                  </table>
                                </div>
                              )}

                              {robustSubTab === 'notes' && (
                                <div>
                                  <div className="statement-header-title">Notes to the Financial Statements</div>
                                  <div className="statement-subtitle">SME Accounting Policy Disclosures (NGN)</div>
                                  
                                  <div style={{ display: 'flex', flexDirection: 'column', gap: '20px', fontSize: '0.85rem' }}>
                                    <div>
                                      <h4 style={{ fontWeight: '700', color: '#1E293B', marginBottom: '6px' }}>Note 1: Basis of Compilation & Significant Accounting Policies</h4>
                                      <p style={{ color: '#475569', lineHeight: '1.5' }}>{robustData.notes.accountingPolicies}</p>
                                    </div>

                                    <div>
                                      <h4 style={{ fontWeight: '700', color: '#1E293B', marginBottom: '6px' }}>Note 2: Gross Revenues Breakdown</h4>
                                      <p style={{ color: '#475569', marginBottom: '8px' }}>{robustData.notes.revenueNote}</p>
                                      <table className="statement-table" style={{ fontSize: '0.8rem' }}>
                                        <thead>
                                          <tr>
                                            <th>Revenue Segment</th>
                                            <th className="text-right">Total (NGN)</th>
                                          </tr>
                                        </thead>
                                        <tbody>
                                          <tr>
                                            <td>Corporate Affairs Registry & Allied Consulting Services</td>
                                            <td className="text-right">{formatMoney(robustData.notes.revenueNote ? robustData.profitAndLoss.revenue : 0)}</td>
                                          </tr>
                                          <tr style={{ fontWeight: 'bold' }}>
                                            <td>Total Revenues</td>
                                            <td className="text-right">{formatMoney(robustData.profitAndLoss.revenue)}</td>
                                          </tr>
                                        </tbody>
                                      </table>
                                    </div>

                                    <div>
                                      <h4 style={{ fontWeight: '700', color: '#1E293B', marginBottom: '6px' }}>Note 3: Property, Plant, & Equipment Cost Reconcilement</h4>
                                      <table className="statement-table" style={{ fontSize: '0.8rem' }}>
                                        <tbody>
                                          <tr>
                                            <td>Opening Cost Balance</td>
                                            <td className="text-right">{formatMoney(robustData.fixedAssetsSchedule.filter(a => a.isPrior).reduce((sum, a) => sum + a.cost, 0))}</td>
                                          </tr>
                                          <tr>
                                            <td>Additions during the period</td>
                                            <td className="text-right">{formatMoney(robustData.fixedAssetsSchedule.filter(a => a.isAddition).reduce((sum, a) => sum + a.cost, 0))}</td>
                                          </tr>
                                          <tr style={{ fontWeight: 'bold' }}>
                                            <td>Closing Asset Cost</td>
                                            <td className="text-right">{formatMoney(robustData.notes.fixedAssetsCost)}</td>
                                          </tr>
                                          <tr>
                                            <td>Less Accumulated Depreciation reserve</td>
                                            <td className="text-right" style={{ color: '#DC2626' }}>({formatMoney(robustData.notes.accumulatedDepreciation)})</td>
                                          </tr>
                                          <tr style={{ fontWeight: 'bold' }}>
                                            <td>Net Book Value (NBV)</td>
                                            <td className="text-right">{formatMoney(robustData.notes.fixedAssetsCost - robustData.notes.accumulatedDepreciation)}</td>
                                          </tr>
                                        </tbody>
                                      </table>
                                    </div>
                                  </div>
                                </div>
                              )}

                              {robustSubTab === 'fa' && (
                                <div>
                                  <div className="statement-header-title">Fixed Asset Schedule</div>
                                  <div className="statement-subtitle">Property, Plant, and Equipment Register (Cost Basis)</div>
                                  <table className="statement-table" style={{ fontSize: '0.8rem' }}>
                                    <thead>
                                      <tr>
                                        <th>Asset Description</th>
                                        <th>Asset Class</th>
                                        <th>Purchase Date</th>
                                        <th className="text-right">Acquisition Cost (NGN)</th>
                                        <th className="text-right">Accumulated Depreciation</th>
                                        <th className="text-right">Net Book Value (NGN)</th>
                                      </tr>
                                    </thead>
                                    <tbody>
                                      {robustData.fixedAssetsSchedule.length > 0 ? (
                                        robustData.fixedAssetsSchedule.map(a => (
                                          <tr key={a.id}>
                                            <td>{a.name}</td>
                                            <td>{a.class}</td>
                                            <td>{a.purchaseDate}</td>
                                            <td className="text-right">{formatMoney(a.cost)}</td>
                                            <td className="text-right">({formatMoney(a.closingAccDep)})</td>
                                            <td className="text-right font-bold">{formatMoney(a.nbv)}</td>
                                          </tr>
                                        ))
                                      ) : (
                                        <tr>
                                          <td colSpan="6" style={{ textAlign: 'center', color: '#94A3B8' }}>No fixed assets owned or acquired in this period.</td>
                                        </tr>
                                      )}
                                      <tr style={{ fontWeight: 'bold', backgroundColor: '#F8FAFC' }}>
                                        <td colSpan="3">TOTAL CAPITAL ASSETS</td>
                                        <td className="text-right">{formatMoney(robustData.balanceSheet.fixedAssetsCost)}</td>
                                        <td className="text-right" style={{ color: '#DC2626' }}>({formatMoney(robustData.balanceSheet.accumulatedDepreciation)})</td>
                                        <td className="text-right">{formatMoney(robustData.balanceSheet.nbv)}</td>
                                      </tr>
                                    </tbody>
                                  </table>
                                </div>
                              )}

                              {robustSubTab === 'dep' && (
                                <div>
                                  <div className="statement-header-title">Depreciation Schedule</div>
                                  <div className="statement-subtitle">Asset Depreciation & Valuations (Straight Line pro-rata)</div>
                                  <table className="statement-table" style={{ fontSize: '0.8rem' }}>
                                    <thead>
                                      <tr>
                                        <th>Asset Name</th>
                                        <th className="text-right">Asset Cost</th>
                                        <th className="text-right">Opening Acc. Dep</th>
                                        <th className="text-right">Depreciation Rate</th>
                                        <th className="text-right">Period Charge (NGN)</th>
                                        <th className="text-right">Closing Acc. Dep</th>
                                      </tr>
                                    </thead>
                                    <tbody>
                                      {robustData.fixedAssetsSchedule.length > 0 ? (
                                        robustData.fixedAssetsSchedule.map(a => (
                                          <tr key={a.id}>
                                            <td>{a.name}</td>
                                            <td className="text-right">{formatMoney(a.cost)}</td>
                                            <td className="text-right">{formatMoney(a.openingAccDep)}</td>
                                            <td className="text-right">{(a.name.toUpperCase().includes('FURNITURE') ? 10 : 20)}%</td>
                                            <td className="text-right font-bold" style={{ color: '#DC2626' }}>{formatMoney(a.currentDep)}</td>
                                            <td className="text-right">{formatMoney(a.closingAccDep)}</td>
                                          </tr>
                                        ))
                                      ) : (
                                        <tr>
                                          <td colSpan="6" style={{ textAlign: 'center', color: '#94A3B8' }}>No depreciation calculations required.</td>
                                        </tr>
                                      )}
                                      <tr style={{ fontWeight: 'bold', backgroundColor: '#F8FAFC' }}>
                                        <td>TOTAL VALUATION CHARGES</td>
                                        <td className="text-right">{formatMoney(robustData.balanceSheet.fixedAssetsCost)}</td>
                                        <td className="text-right">{formatMoney(robustData.fixedAssetsSchedule.reduce((sum, a) => sum + a.openingAccDep, 0))}</td>
                                        <td className="text-right">-</td>
                                        <td className="text-right" style={{ color: '#DC2626' }}>{formatMoney(robustData.profitAndLoss.depreciation)}</td>
                                        <td className="text-right">{formatMoney(robustData.balanceSheet.accumulatedDepreciation)}</td>
                                      </tr>
                                    </tbody>
                                  </table>
                                </div>
                              )}

                              {robustSubTab === 'tb' && (
                                <div>
                                  <div className="statement-header-title">Trial Balance</div>
                                  <div className="statement-subtitle">As at Date: {robustData.endDate} (Double-Entry Verification)</div>
                                  <table className="statement-table" style={{ fontSize: '0.8rem' }}>
                                    <thead>
                                      <tr>
                                        <th>Account Code</th>
                                        <th>Account Name</th>
                                        <th className="text-right">Debit Balance (NGN)</th>
                                        <th className="text-right">Credit Balance (NGN)</th>
                                      </tr>
                                    </thead>
                                    <tbody>
                                      {robustData.trialBalance.map(row => (
                                        <tr key={row.code}>
                                          <td>{row.code}</td>
                                          <td>{row.name}</td>
                                          <td className="text-right">{row.debit > 0 ? formatMoney(row.debit) : '-'}</td>
                                          <td className="text-right">{row.credit > 0 ? formatMoney(row.credit) : '-'}</td>
                                        </tr>
                                      ))}
                                      {/* Revenue and Expense period totals */}
                                      <tr>
                                        <td>4010</td>
                                        <td>Service Revenue (Revenue)</td>
                                        <td className="text-right">-</td>
                                        <td className="text-right">{formatMoney(robustData.profitAndLoss.revenue)}</td>
                                      </tr>
                                      <tr>
                                        <td>5010</td>
                                        <td>Direct Service Cost (Filing costs)</td>
                                        <td className="text-right">{formatMoney(robustData.profitAndLoss.costOfSales)}</td>
                                        <td className="text-right">-</td>
                                      </tr>
                                      {robustData.profitAndLoss.opex.map((e, idx) => (
                                        <tr key={e.category}>
                                          <td>{6010 + idx}</td>
                                          <td>{e.category} (Expense)</td>
                                          <td className="text-right">{formatMoney(e.amount)}</td>
                                          <td className="text-right">-</td>
                                        </tr>
                                      ))}
                                      {robustData.profitAndLoss.depreciation > 0 && (
                                        <tr>
                                          <td>6110</td>
                                          <td>Depreciation Expense</td>
                                          <td className="text-right">{formatMoney(robustData.profitAndLoss.depreciation)}</td>
                                          <td className="text-right">-</td>
                                        </tr>
                                      )}
                                      <tr style={{ fontWeight: 'bold', backgroundColor: '#F8FAFC' }}>
                                        <td colSpan="2">TOTAL TRIAL BALANCE</td>
                                        <td className="text-right">
                                          {formatMoney(
                                            robustData.trialBalance.reduce((sum, r) => sum + r.debit, 0) +
                                            robustData.profitAndLoss.costOfSales + 
                                            robustData.profitAndLoss.opex.reduce((sum, e) => sum + e.amount, 0) +
                                            robustData.profitAndLoss.depreciation
                                          )}
                                        </td>
                                        <td className="text-right">
                                          {formatMoney(
                                            robustData.trialBalance.reduce((sum, r) => sum + r.credit, 0) +
                                            robustData.profitAndLoss.revenue
                                          )}
                                        </td>
                                      </tr>
                                    </tbody>
                                  </table>
                                </div>
                              )}

                              {robustSubTab === 'gl' && (
                                <div>
                                  <div className="statement-header-title">General Ledger</div>
                                  <div className="statement-subtitle">Audit Transaction Ledger (Reporting Currency: NGN)</div>
                                  
                                  <div style={{ display: 'flex', flexDirection: 'column', gap: '24px', maxHeight: '550px', overflowY: 'auto' }}>
                                    {robustData.generalLedger.map(acct => (
                                      <div key={acct.code} style={{ border: '1px solid #E2E8F0', padding: '16px', borderRadius: '4px' }}>
                                        <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '2px solid #0F172A', paddingBottom: '6px', marginBottom: '8px' }}>
                                          <span className="font-bold" style={{ color: '#0F172A' }}>{acct.code} - {acct.name}</span>
                                          <span className="font-bold" style={{ color: '#059669' }}>Ending Balance: {formatMoney(acct.balance)}</span>
                                        </div>
                                        <table className="statement-table" style={{ fontSize: '0.75rem', marginBottom: 0 }}>
                                          <thead>
                                            <tr>
                                              <th>Date</th>
                                              <th>Description</th>
                                              <th className="text-right">Debit (NGN)</th>
                                              <th className="text-right">Credit (NGN)</th>
                                            </tr>
                                          </thead>
                                          <tbody>
                                            {acct.postings.map((p, idx) => (
                                              <tr key={idx} className="ledger-posting-row">
                                                <td>{p.date}</td>
                                                <td>{p.description}</td>
                                                <td className="text-right">{p.debit > 0 ? formatMoney(p.debit) : '-'}</td>
                                                <td className="text-right">{p.credit > 0 ? formatMoney(p.credit) : '-'}</td>
                                              </tr>
                                            ))}
                                          </tbody>
                                        </table>
                                      </div>
                                    ))}
                                  </div>
                                </div>
                              )}

                              {robustSubTab === 'coa' && (
                                <div>
                                  <div className="statement-header-title">Chart of Accounts Index</div>
                                  <div className="statement-subtitle">Corporate Financial Chart Accounts</div>
                                  <table className="statement-table">
                                    <thead>
                                      <tr>
                                        <th>Account Code</th>
                                        <th>Account Name</th>
                                        <th>Account Type</th>
                                      </tr>
                                    </thead>
                                    <tbody>
                                      {robustData.chartOfAccounts.map(row => (
                                        <tr key={row.code}>
                                          <td className="font-bold">{row.code}</td>
                                          <td>{row.name}</td>
                                          <td style={{ color: '#475569', fontWeight: '500' }}>{row.type}</td>
                                        </tr>
                                      ))}
                                    </tbody>
                                  </table>
                                </div>
                              )}

                              {robustSubTab === 'wp' && (
                                <div>
                                  <div className="statement-header-title">Accountant&apos;s Working Papers</div>
                                  <div className="statement-subtitle">Bank Reconciliation and Adjusting Journals (NGN)</div>
                                  
                                  <h4 style={{ fontWeight: '700', color: '#1E293B', marginBottom: '8px', borderBottom: '1px solid #E2E8F0', paddingBottom: '4px' }}>Bank Statement Reconciliation</h4>
                                  <table className="statement-table" style={{ fontSize: '0.85rem' }}>
                                    <tbody>
                                      <tr>
                                        <td>Cash Balance as per General Ledger</td>
                                        <td className="text-right font-bold">{formatMoney(robustData.workingPapers.bankReconciliation.balanceAsPerLedger)}</td>
                                      </tr>
                                      <tr>
                                        <td>Less: Unpresented payments (uncollected checks)</td>
                                        <td className="text-right">({formatMoney(robustData.workingPapers.bankReconciliation.unpresentedCheques)})</td>
                                      </tr>
                                      <tr>
                                        <td>Add: Uncredited deposit items</td>
                                        <td className="text-right">{formatMoney(robustData.workingPapers.bankReconciliation.uncreditedDeposits)}</td>
                                      </tr>
                                      <tr style={{ fontWeight: 'bold', borderTop: '2px solid #0F172A', borderBottom: '3px double #0F172A' }}>
                                        <td>Reconciled Balance as per Access Bank Statement</td>
                                        <td className="text-right">{formatMoney(robustData.workingPapers.bankReconciliation.balanceAsPerStatement)}</td>
                                      </tr>
                                    </tbody>
                                  </table>

                                  <h4 style={{ fontWeight: '700', color: '#1E293B', marginTop: '24px', marginBottom: '8px', borderBottom: '1px solid #E2E8F0', paddingBottom: '4px' }}>Adjusting Journal Entries</h4>
                                  <table className="statement-table" style={{ fontSize: '0.8rem' }}>
                                    <thead>
                                      <tr>
                                        <th>Date</th>
                                        <th>Ledger Accounts</th>
                                        <th className="text-right">Debit (NGN)</th>
                                        <th className="text-right">Credit (NGN)</th>
                                      </tr>
                                    </thead>
                                    <tbody>
                                      {robustData.workingPapers.adjustingEntries.map((j, idx) => (
                                        <tr key={idx}>
                                          <td>{j.date}</td>
                                          <td>
                                            <div className="font-bold">{j.debitAccount}</div>
                                            <div style={{ paddingLeft: '24px', fontStyle: 'italic' }}>to {j.creditAccount}</div>
                                            <div style={{ fontSize: '0.75rem', color: '#64748B', marginTop: '2px' }}>({j.narration})</div>
                                          </td>
                                          <td className="text-right font-bold">{formatMoney(j.amount)}</td>
                                          <td className="text-right font-bold" style={{ paddingTop: '20px' }}>{formatMoney(j.amount)}</td>
                                        </tr>
                                      ))}
                                    </tbody>
                                  </table>
                                </div>
                              )}

                              {/* Signatures & Hash */}
                              <div style={{ display: 'flex', justifyContent: 'space-between', borderTop: '1px solid #E2E8F0', paddingTop: '20px', marginTop: '40px', fontSize: '0.75rem', color: '#64748B' }}>
                                <div>
                                  <div style={{ width: '120px', borderBottom: '1px solid #000', height: '24px' }}></div>
                                  <p style={{ marginTop: '4px' }}>Auditor Verification Office</p>
                                </div>
                                <div style={{ textAlign: 'right' }}>
                                  <p>Consolidated Statement Hash: TCL-FIN-{robustPeriod}-{(robustData.balanceSheet.cashAndBank).toString(36).toUpperCase()}</p>
                                </div>
                              </div>
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                  
                  {/* CONSOLIDATED STATEMENT PRINT PACK - HIDE ON SCREEN, RENDERED IN DOM FOR html2pdf PRINTING */}
                  {robustData && (
                    <div id="robust-financial-pack-print" style={{ position: 'absolute', left: '-9999px', top: '-9999px', width: '800px', backgroundColor: '#FFFFFF', padding: '40px', color: '#0F172A' }}>
                      {/* PAGE 1: COVER PAGE */}
                      <div className="statement-paper" style={{ pageBreakAfter: 'always', display: 'flex', flexDirection: 'column', justifyContent: 'center', height: '1000px', padding: '100px 40px', textAlign: 'center' }}>
                        <div style={{ marginBottom: '40px' }}>
                          <img src="/logo.jpeg" alt="TCL Logo" style={{ width: '120px', height: '120px', borderRadius: '8px', objectFit: 'cover' }} />
                        </div>
                        <h1 style={{ fontSize: '2.5rem', fontWeight: '800', color: '#059669', marginBottom: '8px', textTransform: 'uppercase' }}>{settings.companyName || 'Titobiloba Consults Limited'}</h1>
                        <p style={{ fontSize: '1rem', color: '#475569', marginBottom: '100px' }}>
                          {settings.companyAddress || '78, Aina Road, Agiliti, Mile 12, Kosofe, Lagos State, Nigeria.'}
                        </p>
                        
                        <div style={{ borderTop: '3px solid #059669', borderBottom: '3px solid #059669', padding: '30px 0', margin: '40px 0' }}>
                          <h2 style={{ fontSize: '1.75rem', fontWeight: '700', letterSpacing: '-0.5px', color: '#1E293B', margin: 0 }}>
                            COMPREHENSIVE BUSINESS FINANCIAL REPORT PACK
                          </h2>
                          <p style={{ fontSize: '1.25rem', color: '#059669', fontWeight: '600', marginTop: '10px', margin: 0 }}>
                            Reporting Period: {robustData.periodName}
                          </p>
                        </div>
                        
                        <div style={{ marginTop: '150px', fontSize: '0.85rem', color: '#64748B' }}>
                          <p>Compiled By: Corporate Accounting and Financial Operations Department</p>
                          <p>Date of Publication: {new Date().toISOString().split('T')[0]}</p>
                          <p>Authentication Hash: TCL-AUDIT-{robustPeriod}-{(robustData.balanceSheet.cashAndBank).toString(36).toUpperCase()}</p>
                        </div>
                      </div>

                      {/* PAGE 2: PROFIT OR LOSS */}
                      <div className="statement-paper" style={{ pageBreakAfter: 'always' }}>
                        <div className="statement-header-title">Statement of Profit or Loss</div>
                        <div className="statement-subtitle">For the Period: {robustData.periodName} (Reporting Currency: NGN)</div>
                        <table className="statement-table">
                          <thead>
                            <tr>
                              <th>Account / Narrative Description</th>
                              <th className="text-right">Balance (NGN)</th>
                            </tr>
                          </thead>
                          <tbody>
                            <tr><td className="font-bold">Gross Service Revenue</td><td className="text-right font-bold"></td></tr>
                            <tr><td style={{ paddingLeft: '24px' }}>Client Professional Service Fees</td><td className="text-right text-green">{formatMoney(robustData.profitAndLoss.revenue)}</td></tr>
                            <tr className="subtotal-row"><td>Gross Service Revenues</td><td className="text-right text-green">{formatMoney(robustData.profitAndLoss.revenue)}</td></tr>
                            
                            <tr><td className="font-bold" style={{ paddingTop: '16px' }}>Direct Operations Cost</td><td className="text-right font-bold"></td></tr>
                            <tr><td style={{ paddingLeft: '24px' }}>Registry Statutory filing & stamp duties</td><td className="text-right text-red">({formatMoney(robustData.profitAndLoss.costOfSales)})</td></tr>
                            <tr className="subtotal-row"><td>Total Cost of Sales</td><td className="text-right text-red">({formatMoney(robustData.profitAndLoss.costOfSales)})</td></tr>
                            
                            <tr className="subtotal-row" style={{ backgroundColor: '#F8FAFC' }}>
                              <td className="font-bold">GROSS TRADING PROFIT</td>
                              <td className="text-right font-bold text-green">{formatMoney(robustData.profitAndLoss.grossProfit)}</td>
                            </tr>
                            
                            <tr><td className="font-bold" style={{ paddingTop: '16px' }}>Operating Expenses (OPEX)</td><td className="text-right font-bold"></td></tr>
                            {robustData.profitAndLoss.opex.map(e => (
                              <tr key={e.category}>
                                <td style={{ paddingLeft: '24px' }}>{e.category}</td>
                                <td className="text-right text-red">{formatMoney(e.amount)}</td>
                              </tr>
                            ))}
                            <tr>
                              <td style={{ paddingLeft: '24px' }}>Depreciation Charge (Non-Current assets)</td>
                              <td className="text-right text-red">{formatMoney(robustData.profitAndLoss.depreciation)}</td>
                            </tr>
                            <tr className="subtotal-row"><td>Total Operating Expenses</td><td className="text-right text-red">({formatMoney(robustData.profitAndLoss.totalExpenses)})</td></tr>
                            
                            <tr className="total-row">
                              <td className="font-bold">NET RETAINED PROFIT / (LOSS) PRE-TAX</td>
                              <td className={`text-right font-bold ${robustData.profitAndLoss.netProfit >= 0 ? 'text-green' : 'text-red'}`}>
                                {formatMoney(robustData.profitAndLoss.netProfit)}
                              </td>
                            </tr>
                          </tbody>
                        </table>
                      </div>

                      {/* PAGE 3: BALANCE SHEET */}
                      <div className="statement-paper" style={{ pageBreakAfter: 'always' }}>
                        <div className="statement-header-title">Statement of Financial Position</div>
                        <div className="statement-subtitle">As at Date: {robustData.endDate} (Reporting Currency: NGN)</div>
                        <table className="statement-table">
                          <thead>
                            <tr>
                              <th>Asset Class / Capital Liability Description</th>
                              <th className="text-right">Cost (NGN)</th>
                              <th className="text-right">Depreciation</th>
                              <th className="text-right">Net Value (NGN)</th>
                            </tr>
                          </thead>
                          <tbody>
                            <tr><td className="font-bold" colSpan="4">Non-Current Assets</td></tr>
                            <tr>
                              <td style={{ paddingLeft: '24px' }}>Property, Plant, and Equipment (Schedule 5)</td>
                              <td className="text-right">{formatMoney(robustData.balanceSheet.fixedAssetsCost)}</td>
                              <td className="text-right">({formatMoney(robustData.balanceSheet.accumulatedDepreciation)})</td>
                              <td className="text-right font-bold">{formatMoney(robustData.balanceSheet.nbv)}</td>
                            </tr>
                            <tr className="subtotal-row">
                              <td colSpan="3">Total Non-Current Assets</td>
                              <td className="text-right">{formatMoney(robustData.balanceSheet.nbv)}</td>
                            </tr>

                            <tr><td className="font-bold" style={{ paddingTop: '16px' }} colSpan="4">Current Assets</td></tr>
                            <tr>
                              <td style={{ paddingLeft: '24px' }} colSpan="3">Cash and Cash Equivalents (Sterling/Access bank)</td>
                              <td className="text-right">{formatMoney(robustData.balanceSheet.cashAndBank)}</td>
                            </tr>
                            <tr className="subtotal-row">
                              <td colSpan="3">Total Current Assets</td>
                              <td className="text-right">{formatMoney(robustData.balanceSheet.cashAndBank)}</td>
                            </tr>

                            <tr className="total-row">
                              <td colSpan="3">TOTAL NET EMPLOYED ASSETS</td>
                              <td className="text-right font-bold">{formatMoney(robustData.balanceSheet.totalAssets)}</td>
                            </tr>

                            <tr><td className="font-bold" style={{ paddingTop: '24px' }} colSpan="4">Equity & Reserves</td></tr>
                            <tr>
                              <td style={{ paddingLeft: '24px' }} colSpan="3">Share Capital Seed</td>
                              <td className="text-right">{formatMoney(robustData.balanceSheet.shareCapital)}</td>
                            </tr>
                            <tr>
                              <td style={{ paddingLeft: '24px' }} colSpan="3">Retained Earnings Reserve</td>
                              <td className="text-right">{formatMoney(robustData.balanceSheet.retainedEarnings)}</td>
                            </tr>
                            <tr className="total-row">
                              <td colSpan="3">TOTAL SHAREHOLDERS EQUITY & CAPITAL FUNDS</td>
                              <td className="text-right font-bold">{formatMoney(robustData.balanceSheet.totalEquity)}</td>
                            </tr>
                          </tbody>
                        </table>
                      </div>

                      {/* PAGE 4: CASH FLOW */}
                      <div className="statement-paper" style={{ pageBreakAfter: 'always' }}>
                        <div className="statement-header-title">Statement of Cash Flows</div>
                        <div className="statement-subtitle">For the Period: {robustData.periodName} (Reporting Currency: NGN)</div>
                        <table className="statement-table">
                          <thead>
                            <tr>
                              <th>Cash Flow Activity Summary</th>
                              <th className="text-right">Balance (NGN)</th>
                            </tr>
                          </thead>
                          <tbody>
                            <tr><td className="font-bold">Cash Flow from Operating Activities</td><td className="text-right"></td></tr>
                            <tr><td style={{ paddingLeft: '24px' }}>Net Operational Retained Profit</td><td className="text-right">{formatMoney(robustData.cashFlow.operating.netProfit)}</td></tr>
                            <tr><td style={{ paddingLeft: '24px' }}>Adjustment for Non-Cash Depreciation</td><td className="text-right">{formatMoney(robustData.cashFlow.operating.depreciation)}</td></tr>
                            <tr className="subtotal-row"><td>Net Cash Generated from Operations</td><td className="text-right">{formatMoney(robustData.cashFlow.operating.netOperating)}</td></tr>

                            <tr><td className="font-bold" style={{ paddingTop: '16px' }}>Cash Flow from Investing Activities</td><td className="text-right"></td></tr>
                            <tr><td style={{ paddingLeft: '24px' }}>Acquisition of Fixed Assets (Capital Additions)</td><td className="text-right">{formatMoney(robustData.cashFlow.investing.purchaseOfAssets)}</td></tr>
                            <tr className="subtotal-row"><td>Net Cash Used in Investing Activities</td><td className="text-right">{formatMoney(robustData.cashFlow.investing.purchaseOfAssets)}</td></tr>

                            <tr><td className="font-bold" style={{ paddingTop: '16px' }}>Cash Flow from Financing Activities</td><td className="text-right"></td></tr>
                            <tr><td style={{ paddingLeft: '24px' }}>Drawings / Capital Injections</td><td className="text-right">{formatMoney(robustData.cashFlow.financing.netFinancing)}</td></tr>
                            <tr className="subtotal-row"><td>Net Cash from Financing Activities</td><td className="text-right">{formatMoney(robustData.cashFlow.financing.netFinancing)}</td></tr>

                            <tr className="subtotal-row" style={{ backgroundColor: '#F8FAFC' }}>
                              <td className="font-bold" style={{ paddingTop: '16px' }}>NET CONSOLIDATED INCREASE IN CASH</td>
                              <td className="text-right font-bold">{formatMoney(robustData.cashFlow.netIncreaseInCash)}</td>
                            </tr>

                            <tr>
                              <td>Cash and bank equivalents at beginning of period</td>
                              <td className="text-right">{formatMoney(robustData.cashFlow.openingCash)}</td>
                            </tr>
                            <tr className="total-row">
                              <td>CASH AND BANK BALANCE AT END OF PERIOD</td>
                              <td className="text-right font-bold">{formatMoney(robustData.cashFlow.closingCash)}</td>
                            </tr>
                          </tbody>
                        </table>
                      </div>

                      {/* PAGE 5: NOTES TO STATEMENTS */}
                      <div className="statement-paper" style={{ pageBreakAfter: 'always' }}>
                        <div className="statement-header-title">Notes to the Financial Statements</div>
                        <div className="statement-subtitle">SME Accounting Policy Disclosures (NGN)</div>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px', fontSize: '0.85rem' }}>
                          <div>
                            <h4 style={{ fontWeight: '700', color: '#1E293B', marginBottom: '6px' }}>Note 1: Basis of Compilation & Significant Accounting Policies</h4>
                            <p style={{ color: '#475569', lineHeight: '1.5' }}>{robustData.notes.accountingPolicies}</p>
                          </div>
                          <div>
                            <h4 style={{ fontWeight: '700', color: '#1E293B', marginBottom: '6px' }}>Note 2: Gross Revenues Breakdown</h4>
                            <table className="statement-table" style={{ fontSize: '0.8rem' }}>
                              <thead>
                                <tr>
                                  <th>Revenue Segment</th>
                                  <th className="text-right">Total (NGN)</th>
                                </tr>
                              </thead>
                              <tbody>
                                <tr>
                                  <td>Corporate Affairs Registry & Allied Consulting Services</td>
                                  <td className="text-right">{formatMoney(robustData.profitAndLoss.revenue)}</td>
                                </tr>
                                <tr style={{ fontWeight: 'bold' }}>
                                  <td>Total Revenues</td>
                                  <td className="text-right">{formatMoney(robustData.profitAndLoss.revenue)}</td>
                                </tr>
                              </tbody>
                            </table>
                          </div>
                        </div>
                      </div>

                      {/* PAGE 6: FIXED ASSET REGISTER */}
                      <div className="statement-paper" style={{ pageBreakAfter: 'always' }}>
                        <div className="statement-header-title">Fixed Asset Schedule</div>
                        <div className="statement-subtitle">Property, Plant, and Equipment Register (Cost Basis)</div>
                        <table className="statement-table" style={{ fontSize: '0.8rem' }}>
                          <thead>
                            <tr>
                              <th>Asset Description</th>
                              <th>Asset Class</th>
                              <th>Purchase Date</th>
                              <th className="text-right">Acquisition Cost (NGN)</th>
                              <th className="text-right">Accumulated Depreciation</th>
                              <th className="text-right">Net Book Value (NGN)</th>
                            </tr>
                          </thead>
                          <tbody>
                            {robustData.fixedAssetsSchedule.map(a => (
                              <tr key={a.id}>
                                <td>{a.name}</td>
                                <td>{a.class}</td>
                                <td>{a.purchaseDate}</td>
                                <td className="text-right">{formatMoney(a.cost)}</td>
                                <td className="text-right">({formatMoney(a.closingAccDep)})</td>
                                <td className="text-right font-bold">{formatMoney(a.nbv)}</td>
                              </tr>
                            ))}
                            <tr style={{ fontWeight: 'bold', backgroundColor: '#F8FAFC' }}>
                              <td colSpan="3">TOTAL CAPITAL ASSETS</td>
                              <td className="text-right">{formatMoney(robustData.balanceSheet.fixedAssetsCost)}</td>
                              <td className="text-right" style={{ color: '#DC2626' }}>({formatMoney(robustData.balanceSheet.accumulatedDepreciation)})</td>
                              <td className="text-right">{formatMoney(robustData.balanceSheet.nbv)}</td>
                            </tr>
                          </tbody>
                        </table>
                      </div>

                      {/* PAGE 7: TRIAL BALANCE */}
                      <div className="statement-paper" style={{ pageBreakAfter: 'always' }}>
                        <div className="statement-header-title">Trial Balance</div>
                        <div className="statement-subtitle">As at Date: {robustData.endDate} (Double-Entry Verification)</div>
                        <table className="statement-table" style={{ fontSize: '0.8rem' }}>
                          <thead>
                            <tr>
                              <th>Account Code</th>
                              <th>Account Name</th>
                              <th className="text-right">Debit Balance (NGN)</th>
                              <th className="text-right">Credit Balance (NGN)</th>
                            </tr>
                          </thead>
                          <tbody>
                            {robustData.trialBalance.map(row => (
                              <tr key={row.code}>
                                <td>{row.code}</td>
                                <td>{row.name}</td>
                                <td className="text-right">{row.debit > 0 ? formatMoney(row.debit) : '-'}</td>
                                <td className="text-right">{row.credit > 0 ? formatMoney(row.credit) : '-'}</td>
                              </tr>
                            ))}
                            <tr>
                              <td>4010</td>
                              <td>Service Revenue (Revenue)</td>
                              <td className="text-right">-</td>
                              <td className="text-right">{formatMoney(robustData.profitAndLoss.revenue)}</td>
                            </tr>
                            <tr>
                              <td>5010</td>
                              <td>Direct Service Cost (Filing costs)</td>
                              <td className="text-right">{formatMoney(robustData.profitAndLoss.costOfSales)}</td>
                              <td className="text-right">-</td>
                            </tr>
                            {robustData.profitAndLoss.opex.map((e, idx) => (
                              <tr key={e.category}>
                                <td>{6010 + idx}</td>
                                <td>{e.category} (Expense)</td>
                                <td className="text-right">{formatMoney(e.amount)}</td>
                                <td className="text-right">-</td>
                              </tr>
                            ))}
                            {robustData.profitAndLoss.depreciation > 0 && (
                              <tr>
                                <td>6110</td>
                                <td>Depreciation Expense</td>
                                <td className="text-right">{formatMoney(robustData.profitAndLoss.depreciation)}</td>
                                <td className="text-right">-</td>
                              </tr>
                            )}
                            <tr style={{ fontWeight: 'bold', backgroundColor: '#F8FAFC' }}>
                              <td colSpan="2">TOTAL TRIAL BALANCE</td>
                              <td className="text-right">
                                {formatMoney(
                                  robustData.trialBalance.reduce((sum, r) => sum + r.debit, 0) +
                                  robustData.profitAndLoss.costOfSales + 
                                  robustData.profitAndLoss.opex.reduce((sum, e) => sum + e.amount, 0) +
                                  robustData.profitAndLoss.depreciation
                                )}
                              </td>
                              <td className="text-right">
                                {formatMoney(
                                  robustData.trialBalance.reduce((sum, r) => sum + r.credit, 0) +
                                  robustData.profitAndLoss.revenue
                                )}
                              </td>
                            </tr>
                          </tbody>
                        </table>
                      </div>

                      {/* PAGE 8: WORKING PAPERS */}
                      <div className="statement-paper">
                        <div className="statement-header-title">Accountant&apos;s Working Papers</div>
                        <div className="statement-subtitle">Audit Reconciliations & Adjustment Entries (NGN)</div>
                        
                        <h4 style={{ fontWeight: '700', color: '#1E293B', marginBottom: '8px', borderBottom: '1px solid #E2E8F0', paddingBottom: '4px' }}>Bank Statement Reconciliation</h4>
                        <table className="statement-table" style={{ fontSize: '0.85rem' }}>
                          <tbody>
                            <tr>
                              <td>Cash Balance as per General Ledger</td>
                              <td className="text-right font-bold">{formatMoney(robustData.workingPapers.bankReconciliation.balanceAsPerLedger)}</td>
                            </tr>
                            <tr style={{ fontWeight: 'bold', borderTop: '2px solid #0F172A', borderBottom: '3px double #0F172A' }}>
                              <td>Reconciled Balance as per Access Bank Statement</td>
                              <td className="text-right">{formatMoney(robustData.workingPapers.bankReconciliation.balanceAsPerStatement)}</td>
                            </tr>
                          </tbody>
                        </table>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* TAB 6: SETTINGS */}
              {activeTab === 'settings' && (
                <div className="settings-section">
                  <form onSubmit={handleSaveSettings} className="settings-card">
                    <h3 style={{ marginBottom: '16px' }}>Company Information</h3>
                    
                    <div className="form-group">
                      <label>Company Name</label>
                      <input 
                        type="text" 
                        value={settings.companyName || ''} 
                        onChange={(e) => setSettings({ ...settings, companyName: e.target.value })} 
                      />
                    </div>
                    
                    <div className="form-group">
                      <label>Address</label>
                      <input 
                        type="text" 
                        value={settings.companyAddress || ''} 
                        onChange={(e) => setSettings({ ...settings, companyAddress: e.target.value })} 
                      />
                    </div>

                    <div className="form-group">
                      <label>Phone Number</label>
                      <input 
                        type="text" 
                        value={settings.companyPhone || ''} 
                        onChange={(e) => setSettings({ ...settings, companyPhone: e.target.value })} 
                      />
                    </div>

                    <div className="form-group">
                      <label>Settlement Bank Account Details</label>
                      <textarea 
                        rows="2" 
                        value={settings.bankDetails || ''} 
                        onChange={(e) => setSettings({ ...settings, bankDetails: e.target.value })} 
                        placeholder="e.g. Access Bank - Titobiloba Consults Ltd - 0123456789"
                      />
                    </div>

                    <h3 style={{ margin: '24px 0 16px 0', borderTop: '1px solid var(--border-color)', paddingTop: '20px' }}>
                      Gmail Email Delivery
                    </h3>
                    <p role="status" style={{ color: settings.smtpConfigured ? 'var(--primary-color)' : 'var(--accent-yellow)', marginBottom: '12px' }}>
                      {settings.smtpConfigured
                        ? `Gmail is configured${settings.senderEmail ? ` (${settings.senderEmail})` : ''}.`
                        : 'Gmail is not configured on this server.'}
                    </p>
                    <p style={{ color: 'var(--text-secondary)', marginBottom: '16px' }}>
                      Invoice, receipt, and payment reminder emails use a Gmail App Password kept in the server environment. Configure
                      {' '}GMAIL_USER and GMAIL_APP_PASSWORD in the host settings; never enter the app password here or commit it to the repository.
                    </p>

                    <div style={{ marginTop: '24px' }}>
                      <button type="submit" className="btn btn-primary">
                        Save Configuration
                      </button>
                    </div>
                  </form>
                  <div className="settings-card">
                    <PushNotifications />
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </main>

      {/* --- POPUP MODAL: LOG TRANSACTION --- */}
      {isTxModalOpen && (
        <div className="modal-overlay">
          <form onSubmit={handleAddTx} className="modal-content">
            <div className="modal-header">
              <span className="modal-title">Log Financial Transaction</span>
              <button type="button" className="modal-close" onClick={() => setIsTxModalOpen(false)}>×</button>
            </div>
            
            <div className="modal-body">
              <div className="form-row">
                <div className="form-group">
                  <label>Transaction Type</label>
                  <select 
                    value={newTx.type} 
                    onChange={(e) => setNewTx({ ...newTx, type: e.target.value })}
                  >
                    <option value="income">Income / Payment In</option>
                    <option value="expense">Expense / Payment Out</option>
                  </select>
                </div>

                <div className="form-group">
                  <label>Account</label>
                  <select 
                    value={newTx.account} 
                    onChange={(e) => setNewTx({ ...newTx, account: e.target.value })}
                  >
                    <option value="Bank">Bank Account</option>
                    <option value="Cash">Cash Ledger</option>
                    <option value="Mobile Money">Mobile Money</option>
                  </select>
                </div>
              </div>

              {newTx.type === 'income' ? (
                <div className="form-row">
                  <div className="form-group">
                    <label>Client</label>
                    <select 
                      value={newTx.client_id} 
                      onChange={(e) => setNewTx({ ...newTx, client_id: e.target.value })}
                    >
                      <option value="">-- Optional Client --</option>
                      {clients.map(c => (
                        <option key={c.id} value={c.id}>{c.name}</option>
                      ))}
                    </select>
                  </div>
                  <div className="form-group">
                    <label>Rendered Service</label>
                    <select 
                      value={newTx.service_id} 
                      onChange={(e) => {
                        const sId = e.target.value;
                        const s = services.find(srv => srv.id === sId);
                        setNewTx({ 
                          ...newTx, 
                          service_id: sId,
                          amount: s ? s.price : newTx.amount
                        });
                      }}
                    >
                      <option value="">-- Optional Service --</option>
                      {services.map(s => (
                        <option key={s.id} value={s.id}>{s.name}</option>
                      ))}
                    </select>
                  </div>
                </div>
              ) : (
                <div className="form-group">
                  <label>Expense Category</label>
                  <select 
                    value={newTx.category} 
                    onChange={(e) => setNewTx({ ...newTx, category: e.target.value })}
                  >
                    <option value="Transport">Transport / Travel</option>
                    <option value="Marketing">Marketing & Ads</option>
                    <option value="Internet">Internet / Subscription</option>
                    <option value="Office Supplies">Office Supplies / Printing</option>
                    <option value="Others">Others / Maintenance</option>
                  </select>
                </div>
              )}

              <div className="form-row">
                <div className="form-group">
                  <label>Amount (₦)</label>
                  <input 
                    type="number" 
                    required 
                    value={newTx.amount} 
                    onChange={(e) => setNewTx({ ...newTx, amount: e.target.value })}
                    placeholder="Enter amount"
                  />
                </div>
                <div className="form-group">
                  <label>Date</label>
                  <input 
                    type="date" 
                    required 
                    value={newTx.date} 
                    onChange={(e) => setNewTx({ ...newTx, date: e.target.value })}
                  />
                </div>
              </div>

              <div className="form-group">
                <label>Description / Details</label>
                <input 
                  type="text" 
                  value={newTx.description} 
                  onChange={(e) => setNewTx({ ...newTx, description: e.target.value })}
                  placeholder="e.g. CAC registration fee or Fuel for office generator"
                />
              </div>
            </div>

            <div className="modal-footer">
              <button type="button" className="btn btn-secondary" onClick={() => setIsTxModalOpen(false)}>Cancel</button>
              <button type="submit" className="btn btn-primary">Commit Ledger Entry</button>
            </div>
          </form>
        </div>
      )}

      {/* --- POPUP MODAL: ADD CLIENT --- */}
      {isClientModalOpen && (
        <div className="modal-overlay">
          <form onSubmit={handleAddClient} className="modal-content">
            <div className="modal-header">
              <span className="modal-title">Register Business Client</span>
              <button type="button" className="modal-close" onClick={() => setIsClientModalOpen(false)}>×</button>
            </div>
            
            <div className="modal-body">
              <div className="form-group">
                <label>Client / Company Name</label>
                <input 
                  type="text" 
                  required 
                  value={newClient.name} 
                  onChange={(e) => setNewClient({ ...newClient, name: e.target.value })}
                  placeholder="e.g. ABC Consulting Ltd"
                />
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label>Name of Director / Contact</label>
                  <input 
                    type="text" 
                    value={newClient.director_name} 
                    onChange={(e) => setNewClient({ ...newClient, director_name: e.target.value })}
                    placeholder="e.g. Adewale Johnson"
                  />
                </div>
                <div className="form-group">
                  <label>Registration No. (BN / RC / IT)</label>
                  <input 
                    type="text" 
                    value={newClient.registration_number} 
                    onChange={(e) => setNewClient({ ...newClient, registration_number: e.target.value })}
                    placeholder="e.g. BN 3456789"
                  />
                </div>
              </div>
              <div className="form-group">
                <label>Email Address</label>
                <input 
                  type="email" 
                  value={newClient.email} 
                  onChange={(e) => setNewClient({ ...newClient, email: e.target.value })}
                  placeholder="e.g. contact@client.com"
                />
              </div>
              <div className="form-group">
                <label>Phone Number</label>
                <input 
                  type="text" 
                  value={newClient.phone} 
                  onChange={(e) => setNewClient({ ...newClient, phone: e.target.value })}
                  placeholder="e.g. +234 80 1234 5678"
                />
              </div>
              <div className="form-group">
                <label>Billing Address</label>
                <input 
                  type="text" 
                  value={newClient.address} 
                  onChange={(e) => setNewClient({ ...newClient, address: e.target.value })}
                  placeholder="Street address, city, state"
                />
              </div>

              <div className="form-group" style={{ borderTop: '1px solid var(--border-color)', paddingTop: '16px', marginTop: '16px' }}>
                <label>CAC Registration Type</label>
                <select 
                  value={newClient.registration_type || ''} 
                  onChange={(e) => handleNewClientTypeChange(e.target.value)}
                  style={{ width: '100%', padding: '10px', borderRadius: '6px', border: '1px solid var(--border-color)', backgroundColor: 'var(--input-bg)', color: 'var(--text-primary)' }}
                >
                  <option value="">None / Standard Client</option>
                  <option value="Business Name">Business Name</option>
                  <option value="NGO">NGO</option>
                  <option value="Limited Company">Limited Company</option>
                </select>
              </div>

              {newClient.registration_type && (
                <div className="form-row">
                  <div className="form-group">
                    <label>Registration Date</label>
                    <input 
                      type="date" 
                      required 
                      value={newClient.registration_date || ''} 
                      onChange={(e) => handleNewClientDateChange(e.target.value)}
                    />
                  </div>
                  <div className="form-group">
                    <label>Next Returns Due Date</label>
                    <input 
                      type="date" 
                      disabled 
                      value={newClient.annual_returns_due_date || ''}
                      style={{ backgroundColor: 'var(--panel-bg)', fontWeight: 'bold' }}
                    />
                  </div>
                </div>
              )}

              <div className="form-group" style={{ borderTop: '1px solid var(--border-color)', paddingTop: '16px', marginTop: '8px' }}>
                <label>🎂 Date of Birth (for birthday reminders)</label>
                <input
                  type="date"
                  value={newClient.birthday ? `1900-${newClient.birthday}` : ''}
                  onChange={(e) => {
                    if (e.target.value) {
                      const parts = e.target.value.split('-');
                      setNewClient({ ...newClient, birthday: `${parts[1]}-${parts[2]}` });
                    } else {
                      setNewClient({ ...newClient, birthday: '' });
                    }
                  }}
                  placeholder="MM-DD"
                  style={{ maxWidth: '220px' }}
                />
                <small style={{ color: 'var(--text-secondary)', fontSize: '0.78rem', display: 'block', marginTop: '4px' }}>Only the month and day are saved (no year needed)</small>
              </div>
            </div>

            <div className="modal-footer">
              <button type="button" className="btn btn-secondary" onClick={() => setIsClientModalOpen(false)}>Cancel</button>
              <button type="submit" className="btn btn-primary">Register Client</button>
            </div>
          </form>
        </div>
      )}

      {/* --- POPUP MODAL: ADD SERVICE --- */}
      {isServiceModalOpen && (
        <div className="modal-overlay">
          <form onSubmit={handleAddService} className="modal-content">
            <div className="modal-header">
              <span className="modal-title">Create Service Record</span>
              <button type="button" className="modal-close" onClick={() => setIsServiceModalOpen(false)}>×</button>
            </div>
            
            <div className="modal-body">
              <div className="form-group">
                <label>Service Name</label>
                <input 
                  type="text" 
                  required 
                  value={newService.name} 
                  onChange={(e) => setNewService({ ...newService, name: e.target.value })}
                  placeholder="e.g. Corporate Filing Suite"
                />
              </div>
              <div className="form-group">
                <label>Standard Price (₦)</label>
                <input 
                  type="number" 
                  required 
                  value={newService.price} 
                  onChange={(e) => setNewService({ ...newService, price: e.target.value })}
                  placeholder="e.g. 75000"
                />
              </div>
              <div className="form-group">
                <label>Service Description</label>
                <input 
                  type="text" 
                  value={newService.description} 
                  onChange={(e) => setNewService({ ...newService, description: e.target.value })}
                  placeholder="Brief service description..."
                />
              </div>
            </div>

            <div className="modal-footer">
              <button type="button" className="btn btn-secondary" onClick={() => setIsServiceModalOpen(false)}>Cancel</button>
              <button type="submit" className="btn btn-primary">Save Service</button>
            </div>
          </form>
        </div>
      )}

      {/* --- POPUP MODAL: EDIT SERVICE --- */}
      {isEditServiceModalOpen && (
        <div className="modal-overlay">
          <form onSubmit={handleUpdateService} className="modal-content">
            <div className="modal-header">
              <span className="modal-title">Edit Service Record</span>
              <button type="button" className="modal-close" onClick={() => setIsEditServiceModalOpen(false)}>×</button>
            </div>
            
            <div className="modal-body">
              <div className="form-group">
                <label>Service Name</label>
                <input 
                  type="text" 
                  required 
                  value={editService.name} 
                  onChange={(e) => setEditService({ ...editService, name: e.target.value })}
                  placeholder="e.g. Corporate Filing Suite"
                />
              </div>
              <div className="form-group">
                <label>Standard Price (₦)</label>
                <input 
                  type="number" 
                  required 
                  value={editService.price} 
                  onChange={(e) => setEditService({ ...editService, price: e.target.value })}
                  placeholder="e.g. 75000"
                />
              </div>
              <div className="form-group">
                <label>Service Description</label>
                <input 
                  type="text" 
                  value={editService.description} 
                  onChange={(e) => setEditService({ ...editService, description: e.target.value })}
                  placeholder="Brief service description..."
                />
              </div>
            </div>

            <div className="modal-footer">
              <button type="button" className="btn btn-secondary" onClick={() => setIsEditServiceModalOpen(false)}>Cancel</button>
              <button type="submit" className="btn btn-primary">Update Service</button>
            </div>
          </form>
        </div>
      )}


      {/* --- POPUP MODAL: SEND EMAIL --- */}
      {isEmailModalOpen && (
        <div className="modal-overlay">
          <form onSubmit={handleSendEmail} className="modal-content">
            <div className="modal-header">
              <span className="modal-title">Send PDF via Email</span>
              <button type="button" className="modal-close" onClick={() => setIsEmailModalOpen(false)}>×</button>
            </div>
            
            <div className="modal-body">
              <div className="form-group">
                <label>Recipient Email</label>
                <input 
                  type="email" 
                  required 
                  value={emailDetails.to} 
                  onChange={(e) => setEmailDetails({ ...emailDetails, to: e.target.value })}
                  placeholder="client@example.com"
                />
              </div>
              <div className="form-group">
                <label>Email Subject</label>
                <input 
                  type="text" 
                  required 
                  value={emailDetails.subject} 
                  onChange={(e) => setEmailDetails({ ...emailDetails, subject: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label>Email Message Body</label>
                <textarea 
                  rows="5" 
                  required
                  value={emailDetails.body} 
                  onChange={(e) => setEmailDetails({ ...emailDetails, body: e.target.value })}
                />
              </div>
              <div style={{ fontSize: '0.8rem', padding: '10px', backgroundColor: 'var(--input-bg)', borderRadius: '4px', borderLeft: '3px solid var(--primary-color)' }}>
                <strong>Attachment:</strong> {emailDetails.filename} (Automatic PDF generation)
              </div>
            </div>

            <div className="modal-footer">
              <button type="button" className="btn btn-secondary" onClick={() => setIsEmailModalOpen(false)} disabled={emailSending}>
                Cancel
              </button>
              <button type="submit" className="btn btn-primary" disabled={emailSending}>
                {emailSending ? 'Generating & Sending...' : 'Send PDF'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* --- POPUP MODAL: EDIT RECEIPT --- */}
      {isEditReceiptModalOpen && editReceipt && (
        <div className="modal-overlay">
          <form onSubmit={handleUpdateReceipt} className="modal-content" style={{ maxWidth: '480px' }}>
            <div className="modal-header">
              <span className="modal-title">Edit Receipt — {editReceipt.receipt_number}</span>
              <button type="button" className="modal-close" onClick={() => { setIsEditReceiptModalOpen(false); setEditReceipt(null); }}>×</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label>Amount Settled (₦) <span style={{ color: 'var(--accent-red)' }}>*</span></label>
                <input
                  type="number"
                  required
                  min="1"
                  step="any"
                  value={editReceipt.amount}
                  onChange={(e) => setEditReceipt({ ...editReceipt, amount: e.target.value })}
                />
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label>Receipt Date</label>
                  <input
                    type="date"
                    required
                    value={editReceipt.payment_date}
                    onChange={(e) => setEditReceipt({ ...editReceipt, payment_date: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label>Payment Method</label>
                  <select
                    value={editReceipt.payment_method}
                    onChange={(e) => setEditReceipt({ ...editReceipt, payment_method: e.target.value })}
                  >
                    <option value="Bank Transfer">Bank Transfer</option>
                    <option value="Cash">Cash</option>
                    <option value="POS">POS</option>
                    <option value="Cheque">Cheque</option>
                  </select>
                </div>
              </div>
            </div>
            <div className="modal-footer">
              <button type="button" className="btn btn-secondary" onClick={() => { setIsEditReceiptModalOpen(false); setEditReceipt(null); }}>Cancel</button>
              <button type="submit" className="btn btn-primary">Save Changes</button>
            </div>
          </form>
        </div>
      )}

      {/* --- POPUP MODAL: EDIT INVOICE --- */}
      {editInvoice && (() => {
        const subtotal = editInvoice.items.reduce((sum, item) => sum + Number(item.quantity) * Number(item.unit_price), 0);
        const discount = Number(editInvoice.discount || 0);
        const total = (subtotal - discount) * (1 + Number(editInvoice.tax || 0) / 100);
        return (
          <div className="modal-overlay">
            <form onSubmit={handleUpdateInvoice} className="modal-content" style={{ maxWidth: '900px', maxHeight: '90vh' }}>
              <div className="modal-header">
                <span className="modal-title">Edit Invoice — {editInvoice.invoice_number}</span>
                <button type="button" className="modal-close" onClick={() => setEditInvoice(null)}>×</button>
              </div>
              <div className="modal-body" style={{ overflowY: 'auto' }}>
                <div className="form-row">
                  <div className="form-group">
                    <label>Client</label>
                    <select value={editInvoice.client_id} onChange={(e) => setEditInvoice({ ...editInvoice, client_id: e.target.value })}>
                      <option value="">-- No Client --</option>
                      {clients.map(client => <option key={client.id} value={client.id}>{client.name}</option>)}
                    </select>
                  </div>
                  <div className="form-group">
                    <label>Invoice Number</label>
                    <input type="text" value={editInvoice.invoice_number} disabled />
                  </div>
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label>Issue Date</label>
                    <input type="date" required value={editInvoice.issue_date} onChange={(e) => setEditInvoice({ ...editInvoice, issue_date: e.target.value })} />
                  </div>
                  <div className="form-group">
                    <label>Due Date</label>
                    <input type="date" required min={editInvoice.issue_date} value={editInvoice.due_date} onChange={(e) => setEditInvoice({ ...editInvoice, due_date: e.target.value })} />
                  </div>
                </div>

                <div style={{ margin: '12px 0' }}>
                  <label style={{ display: 'block', marginBottom: '8px', fontWeight: '600' }}>Invoice Line Items</label>
                  {editInvoice.items.map((item, index) => {
                    const itemKind = item.item_kind || detectInvoiceItemKind(item, services);
                    const selectValue = item.service_id
                      ? item.service_id
                      : item.item_kind === 'annual_returns'
                        ? '__preset:annual_returns'
                        : item.item_kind === 'new_registration'
                          ? '__preset:new_registration'
                          : item.item_kind === 'post_incorp'
                            ? '__preset:post_incorp'
                            : '';
                    return (
                    <div key={index} style={{ marginBottom: '12px', padding: '12px', border: '1px solid var(--border-color)', borderRadius: '6px' }}>
                      <div className="form-row">
                        <div className="form-group">
                          <label>Service</label>
                          <select value={selectValue} onChange={(e) => handleEditInvoiceItemChange(index, 'service_id', e.target.value)}>
                            <option value="">-- Choose --</option>
                            <optgroup label="CAC Filings &amp; Post-Incorporation">
                              <option value="__preset:annual_returns">Annual Returns (BN / Ltd / NGO)</option>
                              {!services.some(service => service.name === 'CAC Registration') && (
                                <option value="__preset:new_registration">New Registration (BN / Ltd / NGO)</option>
                              )}
                              <option value="__preset:post_incorp">Post-Incorporation Service</option>
                            </optgroup>
                            <optgroup label="Saved Services">
                              {services.map(service => <option key={service.id} value={service.id}>{service.name}</option>)}
                            </optgroup>
                          </select>
                        </div>
                        <div className="form-group">
                          <label>Description</label>
                          <input type="text" required value={item.description} onChange={(e) => handleEditInvoiceItemChange(index, 'description', e.target.value)} />
                        </div>
                      </div>
                      {(itemKind === 'new_registration' || itemKind === 'annual_returns') && (
                        <div className="form-group">
                          <label>{itemKind === 'annual_returns' ? 'Annual Returns Entity Type' : 'CAC Subtype'}</label>
                          <select value={item.subtype || ''} onChange={(e) => handleEditInvoiceSubtypeChange(index, e.target.value)}>
                            <option value="">-- Choose Subtype --</option>
                            <option value="Business Name">Business Name</option>
                            <option value="Limited Company">Limited Company</option>
                            <option value="NGO">NGO</option>
                          </select>
                        </div>
                      )}
                      {item.item_kind === 'post_incorp' && (
                        <div className="form-group">
                          <label>Post-Incorporation Type</label>
                          <select
                            value={POST_INCORPORATION_PRESETS.find(p => item.description === `Post-Incorporation: ${p}`) || ''}
                            onChange={(e) => handleEditInvoiceItemChange(index, 'description', e.target.value ? `Post-Incorporation: ${e.target.value}` : '')}
                          >
                            <option value="">-- Choose Preset --</option>
                            {POST_INCORPORATION_PRESETS.map(preset => <option key={preset} value={preset}>{preset}</option>)}
                          </select>
                        </div>
                      )}
                      <div className="form-row">
                        <div className="form-group">
                          <label>Quantity</label>
                          <input type="number" required min="0.01" step="any" value={item.quantity} onChange={(e) => handleEditInvoiceItemChange(index, 'quantity', e.target.value)} />
                        </div>
                        <div className="form-group">
                          <label>Unit Price (₦)</label>
                          <input type="number" required min="0" step="any" value={item.unit_price} onChange={(e) => handleEditInvoiceItemChange(index, 'unit_price', e.target.value)} />
                        </div>
                        <div className="form-group">
                          <label>Unit Cost (₦)</label>
                          <input type="number" min="0" step="any" value={item.cost_price} onChange={(e) => handleEditInvoiceItemChange(index, 'cost_price', e.target.value)} />
                        </div>
                        <div className="form-group" style={{ display: 'flex', alignItems: 'end' }}>
                          <button type="button" className="btn btn-danger btn-sm" disabled={editInvoice.items.length === 1} onClick={() => setEditInvoice({
                            ...editInvoice,
                            items: editInvoice.items.filter((_, itemIndex) => itemIndex !== index),
                          })}>
                            Remove
                          </button>
                        </div>
                      </div>
                    </div>
                    );
                  })}
                  <button type="button" className="btn btn-secondary btn-sm" onClick={() => setEditInvoice({
                    ...editInvoice,
                    items: [...editInvoice.items, { service_id: '', item_kind: '', subtype: '', cost_price: '0', description: '', quantity: 1, unit_price: '', amount: 0 }],
                  })}>
                    <IconPlus /> Add Row
                  </button>
                </div>

                <div className="form-row">
                  <div className="form-group">
                    <label>Discount (₦)</label>
                    <input type="number" min="0" step="any" value={editInvoice.discount} onChange={(e) => setEditInvoice({ ...editInvoice, discount: e.target.value })} />
                  </div>
                  <div className="form-group">
                    <label>Tax Rate (%)</label>
                    <input type="number" min="0" max="100" step="any" value={editInvoice.tax} onChange={(e) => setEditInvoice({ ...editInvoice, tax: e.target.value })} />
                  </div>
                </div>
                <div className="form-group">
                  <label>Bank Details</label>
                  <input type="text" value={editInvoice.bank_details} onChange={(e) => setEditInvoice({ ...editInvoice, bank_details: e.target.value })} />
                </div>
                <div className="form-group">
                  <label>Notes / Terms</label>
                  <textarea rows="3" value={editInvoice.notes} onChange={(e) => setEditInvoice({ ...editInvoice, notes: e.target.value })} />
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', padding: '12px', backgroundColor: 'var(--panel-bg)', borderRadius: '6px' }}>
                  <span>Updated invoice total: <strong>{formatMoney(total)}</strong></span>
                  <span>Already paid: <strong>{formatMoney(editInvoice.amount_paid)}</strong></span>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setEditInvoice(null)}>Cancel</button>
                <button type="submit" className="btn btn-primary">Save Invoice</button>
              </div>
            </form>
          </div>
        );
      })()}

      {/* --- POPUP MODAL: LOG INVOICE PAYMENT (PARTIAL / FULL) --- */}
      {isEditPaymentModalOpen && editPaymentInvoice && (() => {
        const balance = Number(editPaymentInvoice.total) - Number(editPaymentInvoice.amount_paid || 0);
        return (
          <div className="modal-overlay">
            <form onSubmit={handleSubmitEditPayment} className="modal-content" style={{ maxWidth: '480px' }}>
              <div className="modal-header">
                <span className="modal-title">Log Payment — {editPaymentInvoice.invoice_number}</span>
                <button type="button" className="modal-close" onClick={() => { setIsEditPaymentModalOpen(false); setEditPaymentInvoice(null); }}>×</button>
              </div>
              <div className="modal-body">
                <div style={{ backgroundColor: 'var(--panel-bg)', padding: '12px', borderRadius: '6px', marginBottom: '16px', fontSize: '0.9rem' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '4px' }}>
                    <span style={{ color: 'var(--text-secondary)' }}>Client:</span>
                    <strong>{clients.find(c => c.id === editPaymentInvoice.client_id)?.name || 'Unknown Client'}</strong>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '4px' }}>
                    <span style={{ color: 'var(--text-secondary)' }}>Billed Total:</span>
                    <strong>{formatMoney(editPaymentInvoice.total)}</strong>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '4px' }}>
                    <span style={{ color: 'var(--text-secondary)' }}>Already Paid:</span>
                    <strong style={{ color: '#059669' }}>{formatMoney(editPaymentInvoice.amount_paid || 0)}</strong>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', borderTop: '1px solid var(--border-color)', paddingTop: '6px', marginTop: '6px' }}>
                    <span style={{ color: 'var(--text-secondary)' }}>Remaining Balance:</span>
                    <strong style={{ color: '#D97706' }}>{formatMoney(balance)}</strong>
                  </div>
                </div>

                <div className="form-group">
                  <label>Amount to Pay (₦) <span style={{ color: 'var(--accent-red)' }}>*</span></label>
                  <input
                    type="number"
                    required
                    min="1"
                    max={balance}
                    step="any"
                    value={editPaymentAmount}
                    onChange={(e) => setEditPaymentAmount(e.target.value)}
                    placeholder="Enter amount"
                  />
                  <small style={{ color: 'var(--text-secondary)', display: 'block', marginTop: '4px' }}>
                    Must be between ₦1 and {formatMoney(balance)}
                  </small>
                </div>

                <div className="form-row">
                  <div className="form-group">
                    <label>Payment Date</label>
                    <input
                      type="date"
                      required
                      value={editPaymentDate}
                      onChange={(e) => setEditPaymentDate(e.target.value)}
                    />
                  </div>
                  <div className="form-group">
                    <label>Payment Method</label>
                    <select
                      value={editPaymentMethod}
                      onChange={(e) => setEditPaymentMethod(e.target.value)}
                    >
                      <option value="Bank Transfer">Bank Transfer</option>
                      <option value="Cash">Cash</option>
                      <option value="POS">POS</option>
                      <option value="Cheque">Cheque</option>
                    </select>
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => { setIsEditPaymentModalOpen(false); setEditPaymentInvoice(null); }}>Cancel</button>
                <button type="submit" className="btn btn-primary">Log Payment</button>
              </div>
            </form>
          </div>
        );
      })()}

      {/* --- POPUP MODAL: ADD COMPANY TO ANNUAL RETURNS --- */}
      {isARAddCompanyOpen && (() => {
        const unregisteredClients = clients.filter(c => !c.registration_type || !c.annual_returns_due_date);
        const filteredUnreg = arClientSearch.trim()
          ? unregisteredClients.filter(c => c.name.toLowerCase().includes(arClientSearch.toLowerCase()) || (c.phone && c.phone.includes(arClientSearch)))
          : unregisteredClients;
        const selectedExistingClient = clients.find(c => c.id === arExistingClientId);

        return (
          <div className="modal-overlay">
            <form onSubmit={handleARAddCompanySubmit} className="modal-content" style={{ maxWidth: '560px' }}>
              <div className="modal-header">
                <span className="modal-title">Add Company to Annual Returns</span>
                <button type="button" className="modal-close" onClick={() => { setIsARAddCompanyOpen(false); setArClientSearch(''); setArExistingClientId(''); setArExistingRegDetails({ registration_type: '', registration_date: '', annual_returns_due_date: '' }); }}>×</button>
              </div>

              <div className="modal-body">
                {/* Mode Toggle */}
                <div style={{ display: 'flex', gap: '8px', marginBottom: '24px', backgroundColor: 'var(--panel-bg)', borderRadius: '10px', padding: '6px' }}>
                  <button
                    type="button"
                    id="ar-mode-new"
                    onClick={() => setArAddMode('new')}
                    style={{
                      flex: 1, padding: '10px', border: 'none', borderRadius: '7px', cursor: 'pointer', fontWeight: '600', fontSize: '0.9rem',
                      backgroundColor: arAddMode === 'new' ? 'var(--primary-color)' : 'transparent',
                      color: arAddMode === 'new' ? '#fff' : 'var(--text-secondary)',
                      transition: 'all 0.2s'
                    }}
                  >
                    🏢 Register New Company
                  </button>
                  <button
                    type="button"
                    id="ar-mode-existing"
                    onClick={() => setArAddMode('existing')}
                    style={{
                      flex: 1, padding: '10px', border: 'none', borderRadius: '7px', cursor: 'pointer', fontWeight: '600', fontSize: '0.9rem',
                      backgroundColor: arAddMode === 'existing' ? 'var(--primary-color)' : 'transparent',
                      color: arAddMode === 'existing' ? '#fff' : 'var(--text-secondary)',
                      transition: 'all 0.2s'
                    }}
                  >
                    👥 From Existing Clients
                  </button>
                </div>

                {/* --- NEW COMPANY MODE --- */}
                {arAddMode === 'new' && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0px' }}>
                    <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', marginBottom: '16px', padding: '10px', backgroundColor: 'var(--panel-bg)', borderRadius: '6px', borderLeft: '3px solid var(--primary-color)' }}>
                      This will create a new client record and immediately add them to the Annual Returns tracker.
                    </div>
                    <div className="form-group">
                      <label>Company / Entity Name *</label>
                      <input type="text" required id="ar-new-name" value={arNewCompany.name} onChange={(e) => setArNewCompany({ ...arNewCompany, name: e.target.value })} placeholder="e.g. Sunrise Ventures Ltd" />
                    </div>
                    <div className="form-row">
                      <div className="form-group">
                        <label>Phone Number</label>
                        <input type="text" id="ar-new-phone" value={arNewCompany.phone} onChange={(e) => setArNewCompany({ ...arNewCompany, phone: e.target.value })} placeholder="e.g. 2348012345678" />
                      </div>
                      <div className="form-group">
                        <label>Email Address</label>
                        <input type="email" id="ar-new-email" value={arNewCompany.email} onChange={(e) => setArNewCompany({ ...arNewCompany, email: e.target.value })} placeholder="contact@company.com" />
                      </div>
                    </div>
                    <div className="form-group">
                      <label>Address</label>
                      <input type="text" id="ar-new-address" value={arNewCompany.address} onChange={(e) => setArNewCompany({ ...arNewCompany, address: e.target.value })} placeholder="Street address, city, state" />
                    </div>
                    <div style={{ borderTop: '1px solid var(--border-color)', paddingTop: '16px', marginTop: '8px' }}>
                      <div className="form-group">
                        <label>CAC Registration Type *</label>
                        <select id="ar-new-type" required value={arNewCompany.registration_type} onChange={(e) => handleARNewCompanyTypeChange(e.target.value)} style={{ width: '100%', padding: '10px', borderRadius: '6px', border: '1px solid var(--border-color)', backgroundColor: 'var(--input-bg)', color: 'var(--text-primary)' }}>
                          <option value="">Select registration type...</option>
                          <option value="Business Name">Business Name</option>
                          <option value="NGO">NGO</option>
                          <option value="Limited Company">Limited Company</option>
                        </select>
                      </div>
                      {arNewCompany.registration_type && (
                        <div className="form-row">
                          <div className="form-group">
                            <label>CAC Registration Date *</label>
                            <input type="date" id="ar-new-regdate" required value={arNewCompany.registration_date} onChange={(e) => handleARNewCompanyDateChange(e.target.value)} />
                          </div>
                          <div className="form-group">
                            <label>First Returns Due Date (auto-calculated)</label>
                            <input type="date" disabled value={arNewCompany.annual_returns_due_date} style={{ backgroundColor: 'var(--panel-bg)', fontWeight: 'bold', color: 'var(--primary-color)' }} />
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {/* --- EXISTING CLIENT MODE --- */}
                {arAddMode === 'existing' && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0px' }}>
                    <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', marginBottom: '16px', padding: '10px', backgroundColor: 'var(--panel-bg)', borderRadius: '6px', borderLeft: '3px solid var(--accent-yellow)' }}>
                      Select a client you have previously registered and fill in their CAC details to enable annual returns tracking.
                    </div>

                    {/* Client Search */}
                    <div className="form-group">
                      <label>Search Clients</label>
                      <div style={{ position: 'relative' }}>
                        <span style={{ position: 'absolute', left: '10px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-secondary)' }}><IconSearch /></span>
                        <input
                          type="text"
                          id="ar-existing-search"
                          value={arClientSearch}
                          onChange={(e) => { setArClientSearch(e.target.value); setArExistingClientId(''); }}
                          placeholder="Search by name or phone..."
                          style={{ paddingLeft: '36px' }}
                        />
                      </div>
                    </div>

                    {/* Client List */}
                    {!arExistingClientId && (
                      <div style={{ maxHeight: '180px', overflowY: 'auto', border: '1px solid var(--border-color)', borderRadius: '8px', marginBottom: '16px' }}>
                        {filteredUnreg.length === 0 ? (
                          <p style={{ padding: '16px', textAlign: 'center', color: 'var(--text-secondary)', fontSize: '0.85rem' }}>
                            {unregisteredClients.length === 0 ? 'All your clients already have registration details.' : 'No clients match your search.'}
                          </p>
                        ) : (
                          filteredUnreg.map(c => (
                            <div
                              key={c.id}
                              onClick={() => { setArExistingClientId(c.id); setArClientSearch(c.name); }}
                              style={{
                                padding: '12px 16px', cursor: 'pointer', display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                                borderBottom: '1px solid var(--border-color)', transition: 'background 0.15s'
                              }}
                              onMouseEnter={e => e.currentTarget.style.backgroundColor = 'var(--panel-bg)'}
                              onMouseLeave={e => e.currentTarget.style.backgroundColor = 'transparent'}
                            >
                              <div>
                                <strong style={{ fontSize: '0.9rem' }}>{c.name}</strong>
                                <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>{c.phone || 'No phone'}</div>
                              </div>
                              <span style={{ fontSize: '0.75rem', padding: '3px 8px', backgroundColor: 'rgba(245,158,11,0.1)', color: 'var(--accent-yellow)', borderRadius: '12px', fontWeight: '600' }}>No registration</span>
                            </div>
                          ))
                        )}
                      </div>
                    )}

                    {/* Selected Client Confirmation */}
                    {arExistingClientId && selectedExistingClient && (
                      <div style={{ padding: '12px 16px', backgroundColor: 'rgba(16,185,129,0.07)', border: '1px solid var(--primary-color)', borderRadius: '8px', marginBottom: '16px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <div>
                          <strong>{selectedExistingClient.name}</strong>
                          <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>{selectedExistingClient.phone}</div>
                        </div>
                        <button type="button" onClick={() => { setArExistingClientId(''); setArClientSearch(''); setArExistingRegDetails({ registration_type: '', registration_date: '', annual_returns_due_date: '' }); }} style={{ background: 'none', border: 'none', color: 'var(--accent-red)', cursor: 'pointer', fontSize: '1.1rem', fontWeight: 'bold' }}>✕</button>
                      </div>
                    )}

                    {/* Registration Details for selected existing client */}
                    {arExistingClientId && (
                      <div style={{ borderTop: '1px solid var(--border-color)', paddingTop: '16px' }}>
                        <div className="form-group">
                          <label>CAC Registration Type *</label>
                          <select id="ar-existing-type" required value={arExistingRegDetails.registration_type} onChange={(e) => handleARExistingRegTypeChange(e.target.value)} style={{ width: '100%', padding: '10px', borderRadius: '6px', border: '1px solid var(--border-color)', backgroundColor: 'var(--input-bg)', color: 'var(--text-primary)' }}>
                            <option value="">Select registration type...</option>
                            <option value="Business Name">Business Name</option>
                            <option value="NGO">NGO</option>
                            <option value="Limited Company">Limited Company</option>
                          </select>
                        </div>
                        {arExistingRegDetails.registration_type && (
                          <div className="form-row">
                            <div className="form-group">
                              <label>CAC Registration Date *</label>
                              <input type="date" id="ar-existing-regdate" required value={arExistingRegDetails.registration_date} onChange={(e) => handleARExistingRegDateChange(e.target.value)} />
                            </div>
                            <div className="form-group">
                              <label>First Returns Due Date (auto-calculated)</label>
                              <input type="date" disabled value={arExistingRegDetails.annual_returns_due_date} style={{ backgroundColor: 'var(--panel-bg)', fontWeight: 'bold', color: 'var(--primary-color)' }} />
                            </div>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                )}
              </div>

              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => { setIsARAddCompanyOpen(false); setArClientSearch(''); setArExistingClientId(''); setArExistingRegDetails({ registration_type: '', registration_date: '', annual_returns_due_date: '' }); }}>Cancel</button>
                <button type="submit" className="btn btn-primary" id="ar-add-company-submit">
                  {arAddMode === 'new' ? '🏢 Register & Add to Tracker' : '✅ Save Registration Details'}
                </button>
              </div>
            </form>
          </div>
        );
      })()}

      {/* --- POPUP MODAL: CREATE INDEPENDENT RECEIPT --- */}
      {isIndependentReceiptOpen && (() => {
        const receiptSelectValue = receiptItem.service_id
          ? receiptItem.service_id
          : receiptItem.item_kind === 'annual_returns'
            ? '__preset:annual_returns'
            : receiptItem.item_kind === 'new_registration'
              ? '__preset:new_registration'
              : receiptItem.item_kind === 'post_incorp'
                ? '__preset:post_incorp'
                : '';
        const showSubtype = receiptItem.item_kind === 'annual_returns' || receiptItem.item_kind === 'new_registration';
        const priceTable = receiptItem.item_kind === 'new_registration'
          ? DEFAULT_SUBTYPE_PRICES.new_registration
          : DEFAULT_SUBTYPE_PRICES.annual_returns;
        const receiptTotal = Number(receiptItem.quantity || 0) * Number(receiptItem.unit_price || 0);

        return (
          <div className="modal-overlay">
            <form onSubmit={handleCreateIndependentReceipt} className="modal-content" style={{ maxWidth: '680px', maxHeight: '92vh' }}>
              <div className="modal-header">
                <span className="modal-title">Create Independent Receipt</span>
                <button type="button" className="modal-close" onClick={() => setIsIndependentReceiptOpen(false)}>×</button>
              </div>
              <div className="modal-body" style={{ overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '16px' }}>
                <div className="client-mode-toggle">
                  <button
                    type="button"
                    className={`client-mode-btn ${receiptClientMode === 'existing' ? 'active' : ''}`}
                    onClick={() => setReceiptClientMode('existing')}
                  >
                    Existing Registered Client
                  </button>
                  <button
                    type="button"
                    className={`client-mode-btn ${receiptClientMode === 'new' ? 'active' : ''}`}
                    onClick={() => setReceiptClientMode('new')}
                  >
                    New / External Business
                  </button>
                </div>

                {receiptClientMode === 'existing' ? (
                  <div className="form-group" style={{ marginBottom: 0 }}>
                    <label htmlFor="ind-receipt-client">Select Client *</label>
                    <select
                      id="ind-receipt-client"
                      required
                      value={receiptClientId}
                      onChange={(e) => {
                        const id = e.target.value;
                        setReceiptClientId(id);
                        const chosen = clients.find(c => c.id === id);
                        if (chosen?.registration_type && (receiptItem.item_kind === 'annual_returns' || receiptItem.item_kind === 'new_registration')) {
                          handleReceiptSubtypeChange(chosen.registration_type);
                        }
                      }}
                    >
                      <option value="">-- Choose Client --</option>
                      {clients.map(c => (
                        <option key={c.id} value={c.id}>
                          {c.name}{c.registration_number ? ` (${c.registration_number})` : ''}{c.registration_type ? ` — ${c.registration_type}` : ''}
                        </option>
                      ))}
                    </select>
                  </div>
                ) : (
                  renderExternalBusinessFields(
                    receiptNewBusiness,
                    setReceiptNewBusiness,
                    'ind-rct-biz',
                    (regType) => {
                      if (regType && (receiptItem.item_kind === 'annual_returns' || receiptItem.item_kind === 'new_registration')) {
                        handleReceiptSubtypeChange(regType);
                      }
                    }
                  )
                )}

                <div style={{ borderTop: '1px solid var(--border-color)', paddingTop: '14px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
                  <h4 style={{ fontSize: '0.95rem', margin: 0 }}>Service &amp; Payment Details</h4>

                  <div className="form-row">
                    <div className="form-group">
                      <label htmlFor="ind-rct-service">Service Type *</label>
                      <select
                        id="ind-rct-service"
                        value={receiptSelectValue}
                        onChange={(e) => handleReceiptServiceSelect(e.target.value)}
                      >
                        <option value="">-- Choose Service --</option>
                        <optgroup label="CAC Filings &amp; Post-Incorporation">
                          <option value="__preset:annual_returns">Annual Returns (BN / Ltd / NGO)</option>
                          {!services.some(s => s.name === 'CAC Registration') && (
                            <option value="__preset:new_registration">New Registration (BN / Ltd / NGO)</option>
                          )}
                          <option value="__preset:post_incorp">Post-Incorporation Service</option>
                        </optgroup>
                        <optgroup label="Saved Services">
                          {services.map(s => (
                            <option key={s.id} value={s.id}>{s.name}</option>
                          ))}
                        </optgroup>
                      </select>
                    </div>

                    {showSubtype && (
                      <div className="form-group">
                        <label htmlFor="ind-rct-subtype">
                          {receiptItem.item_kind === 'annual_returns' ? 'Annual Returns Entity Type' : 'Registration Entity Type'}
                        </label>
                        <select
                          id="ind-rct-subtype"
                          value={receiptItem.subtype || ''}
                          onChange={(e) => handleReceiptSubtypeChange(e.target.value)}
                        >
                          <option value="Business Name">Business Name ({formatMoney(priceTable['Business Name'])})</option>
                          <option value="Limited Company">Limited Company ({formatMoney(priceTable['Limited Company'])})</option>
                          <option value="NGO">NGO ({formatMoney(priceTable['NGO'])})</option>
                        </select>
                      </div>
                    )}

                    {receiptItem.item_kind === 'post_incorp' && (
                      <div className="form-group">
                        <label htmlFor="ind-rct-post">Post-Incorporation Service</label>
                        <select
                          id="ind-rct-post"
                          value={POST_INCORPORATION_PRESETS.find(p => receiptItem.description === `Post-Incorporation: ${p}`) || ''}
                          onChange={(e) => setReceiptItem({ ...receiptItem, description: e.target.value ? `Post-Incorporation: ${e.target.value}` : '' })}
                        >
                          <option value="">-- Choose Preset --</option>
                          {POST_INCORPORATION_PRESETS.map(p => <option key={p} value={p}>{p}</option>)}
                        </select>
                      </div>
                    )}
                  </div>

                  <div className="form-group">
                    <label htmlFor="ind-rct-desc">Description on Receipt *</label>
                    <input
                      id="ind-rct-desc"
                      type="text"
                      required
                      value={receiptItem.description}
                      onChange={(e) => setReceiptItem({ ...receiptItem, description: e.target.value })}
                      placeholder="e.g. Annual Returns: Business Name"
                    />
                  </div>

                  <div className="form-row">
                    <div className="form-group">
                      <label htmlFor="ind-rct-qty">Quantity</label>
                      <input
                        id="ind-rct-qty"
                        type="number"
                        min="1"
                        required
                        value={receiptItem.quantity}
                        onChange={(e) => setReceiptItem({ ...receiptItem, quantity: e.target.value === '' ? '' : Number(e.target.value) })}
                      />
                    </div>
                    <div className="form-group">
                      <label htmlFor="ind-rct-amount">Unit Amount Paid (₦) *</label>
                      <input
                        id="ind-rct-amount"
                        type="number"
                        min="1"
                        step="any"
                        required
                        value={receiptItem.unit_price}
                        onChange={(e) => setReceiptItem({ ...receiptItem, unit_price: e.target.value === '' ? '' : Number(e.target.value) })}
                      />
                    </div>
                    <div className="form-group">
                      <label htmlFor="ind-rct-cost">Cost Price (₦)</label>
                      <input
                        id="ind-rct-cost"
                        type="number"
                        min="0"
                        step="any"
                        value={receiptItem.cost_price}
                        onChange={(e) => setReceiptItem({ ...receiptItem, cost_price: e.target.value === '' ? '' : Number(e.target.value) })}
                      />
                    </div>
                  </div>

                  <div className="form-row">
                    <div className="form-group">
                      <label htmlFor="ind-rct-date">Payment Date *</label>
                      <input
                        id="ind-rct-date"
                        type="date"
                        required
                        value={receiptPaymentDate}
                        onChange={(e) => setReceiptPaymentDate(e.target.value)}
                      />
                    </div>
                    <div className="form-group">
                      <label htmlFor="ind-rct-method">Payment Method</label>
                      <select
                        id="ind-rct-method"
                        value={receiptPaymentMethod}
                        onChange={(e) => setReceiptPaymentMethod(e.target.value)}
                      >
                        <option value="Bank Transfer">Bank Transfer</option>
                        <option value="Cash">Cash</option>
                        <option value="POS">POS</option>
                        <option value="Cheque">Cheque</option>
                      </select>
                    </div>
                  </div>

                  <div className="form-group" style={{ marginBottom: 0 }}>
                    <label htmlFor="ind-rct-notes">Notes (Optional)</label>
                    <textarea
                      id="ind-rct-notes"
                      rows="2"
                      value={receiptNotes}
                      onChange={(e) => setReceiptNotes(e.target.value)}
                      placeholder="Any additional receipt notes or filing reference..."
                    />
                  </div>

                  <div className="receipt-total-summary">
                    <span>Total Receipt Amount:</span>
                    <strong>{formatMoney(receiptTotal)}</strong>
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setIsIndependentReceiptOpen(false)} disabled={receiptSaving}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" disabled={receiptSaving}>
                  {receiptSaving ? 'Saving Receipt...' : 'Save Receipt & Add to Tracker'}
                </button>
              </div>
            </form>
          </div>
        );
      })()}

      {/* --- POPUP MODAL: MARK ANNUAL RETURNS AS DONE --- */}
      {isARSyncModalOpen && arSyncClient && (
        <div className="modal-overlay">
          <div className="modal-content" style={{ maxWidth: '480px' }}>
            <div className="modal-header">
              <span className="modal-title">Complete Filing Cycle</span>
              <button type="button" className="modal-close" onClick={() => { setIsARSyncModalOpen(false); setArSyncClient(null); }}>×</button>
            </div>
            
            <div className="modal-body">
              <p style={{ marginBottom: '16px', lineHeight: '1.5' }}>
                Confirming that the annual returns filing cycle for <strong>{arSyncClient.name}</strong> is completed.
              </p>

              <div style={{ backgroundColor: 'var(--panel-bg)', padding: '16px', borderRadius: '8px', borderLeft: '4px solid var(--primary-color)', marginBottom: '20px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
                  <span style={{ color: 'var(--text-secondary)' }}>Filing Cycle:</span>
                  <strong>{arSyncClient.annual_returns_due_date}</strong>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
                  <span style={{ color: 'var(--text-secondary)' }}>Next Cycle Due:</span>
                  <strong style={{ color: 'var(--primary-color)' }}>{addOneYear(arSyncClient.annual_returns_due_date)}</strong>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', borderTop: '1px solid var(--border-color)', paddingTop: '8px', marginTop: '8px' }}>
                  <span style={{ color: 'var(--text-secondary)' }}>Filing Fee:</span>
                  <span>{formatMoney(getAnnualReturnDetails(arSyncClient)?.filingFee)}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ color: 'var(--text-secondary)' }}>Service Fee:</span>
                  <span>{formatMoney(getAnnualReturnDetails(arSyncClient)?.serviceFee)}</span>
                </div>
                {getAnnualReturnDetails(arSyncClient)?.penalty > 0 && (
                  <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--accent-red)' }}>
                    <span>Penalty Accrued:</span>
                    <strong>{formatMoney(getAnnualReturnDetails(arSyncClient)?.penalty)}</strong>
                  </div>
                )}
                <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 'bold', fontSize: '1.05rem', borderTop: '1px solid var(--border-color)', paddingTop: '8px', marginTop: '8px' }}>
                  <span>Total Collected:</span>
                  <span style={{ color: 'var(--primary-color)' }}>{formatMoney(getAnnualReturnDetails(arSyncClient)?.total)}</span>
                </div>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <input 
                  type="checkbox" 
                  id="arSyncLogLedger" 
                  checked={arSyncLogLedger} 
                  onChange={(e) => setArSyncLogLedger(e.target.checked)}
                  style={{ width: '16px', height: '16px', accentColor: 'var(--primary-color)', cursor: 'pointer' }}
                />
                <label htmlFor="arSyncLogLedger" style={{ cursor: 'pointer', fontWeight: '500', fontSize: '0.9rem' }}>
                  Log this payment in the Transactions Ledger
                </label>
              </div>
            </div>

            <div className="modal-footer">
              <button type="button" className="btn btn-secondary" onClick={() => { setIsARSyncModalOpen(false); setArSyncClient(null); }}>
                Cancel
              </button>
              <button type="button" className="btn btn-primary" onClick={handleCompleteAnnualReturn}>
                Confirm Completion
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
