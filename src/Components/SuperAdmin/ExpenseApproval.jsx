import React, { useState, useMemo, useCallback } from 'react';
import { FaEdit, FaTrashAlt, FaPlus, FaEye } from 'react-icons/fa';
import DynamicForm from "../Reusable/DynamicForm"; 
import DynamicTable from "../Reusable/DynamicTable"; 
import '../../Styles/SuperAdmin/ExpenseApprovalForm.css'; 

// --- 1. MOCK DATA ---
const initialExpenses = [
    { 
        id: 1, 
        teacherName: "CA Ramesh Kumar", 
        employeeId: "TCH502", 
        institution: "MKCE",
        course: "B.Tech",
        level: "L1",
        programme: "Engineering",
        batch: "2024-2028",
        class: "A",
        expenseType: "Travel",
        paymentMode: "Self-paid",
        expenseDate: "2025-10-05", 
        submittedDate: "06-10-2025", 
        status: "Pending", 
        totalAmount: "2500", 
        approvalDate: "-", 
        lineItems: [
            { purpose: "Flight ticket", start_date: "2025-10-05", end_date: "2025-10-05", amount: "1800" }, 
            { purpose: "Local taxi fair", start_date: "2025-10-05", end_date: "2025-10-05", amount: "700" },
        ],
        Document: "travel_receipt.pdf"
    },
    { 
        id: 2, 
        teacherName: "Prof. Priya Singh", 
        employeeId: "TCH510", 
        institution: "MKCE",
        course: "MBA",
        level: "L2",
        programme: "Management",
        batch: "2023-2025",
        class: "B",
        expenseType: "Training",
        paymentMode: "Institute Advance",
        expenseDate: "2025-09-12",
        submittedDate: "15-09-2025", 
        status: "Approved", 
        totalAmount: "1800", 
        approvalDate: "16-09-2025", 
        lineItems: [
            { purpose: "Software license", start_date: "2025-09-12", end_date: "2025-09-12", amount: "1500" }, 
            { purpose: "Printing materials", start_date: "2025-09-12", end_date: "2025-09-12", amount: "300" }, 
        ],
        Document: "software_invoice.pdf"
    },
    { 
        id: 3, 
        teacherName: "CA Ramesh Kumar", 
        employeeId: "TCH502", 
        institution: "MKCE",
        course: "B.Tech",
        level: "L1",
        programme: "Engineering",
        batch: "2024-2028",
        class: "A",
        expenseType: "Accommodation",
        paymentMode: "Self-paid",
        expenseDate: "2025-10-01",
        submittedDate: "01-10-2025", 
        status: "Rejected", 
        totalAmount: "4200", 
        approvalDate: "03-10-2025", 
        lineItems: [
            { purpose: "Hotel stay", start_date: "2025-10-01", end_date: "2025-10-03", amount: "4200" }, 
        ],
        Document: "hotel_bill.pdf"
    },
];

// --- 2. CONFIGURATION ARRAYS ---
const COMMON_PURPOSES = [
    'Flight ticket', 'Local taxi fair', 'Software license', 
    'Printing materials', 'Hotel stay', 'Team lunch', 'Fuel', 'Stationery'
];

const OPTION_SETS = {
    institution: [{value: 'MKCE', label: 'MKCE'}, {value: 'MKU', label: 'MKU'}],
    course: [{value: 'B.Tech', label: 'B.Tech'}, {value: 'MBA', label: 'MBA'}, {value: 'CA', label: 'CA'}],
    level: [{value: 'L1', label: 'Level 1'}, {value: 'L2', label: 'Level 2'}],
    programme: [{value: 'Engineering', label: 'Engineering'}, {value: 'Management', label: 'Management'}],
    batch: [{value: '2023-2025', label: '2023-2025'}, {value: '2024-2028', label: '2024-2028'}],
    class: [{value: 'A', label: 'Section A'}, {value: 'B', label: 'Section B'}],
};

const CURRENT_TEACHER_CONTEXT = {
    teacherName: "CA Ramesh Kumar",
    employeeId: "TCH502",
};

const currencyToNumber = (currencyString) => {
    if (typeof currencyString === 'number') return currencyString;
    if (!currencyString) return 0;
    return parseFloat(String(currencyString).replace(/[^0-9.-]+/g,""));
};

// --- 3. COLUMN DEFINITIONS ---
const EXPENSE_COLUMN_ORDER = [
    'id', 
    'teacherName', 
    'institution', 
    'course',      
    'batch',       
    'lineItemPurposes', 
    'submittedDate', 
    'status',
    'totalAmount', 
    'Document', 
];

const columnDisplayNameMap = {
    id: 'ID',
    teacherName: 'Teacher',
    institution: 'Institution',
    course: 'Course',
    batch: 'Batch',
    lineItemPurposes: 'Details (Purpose | Date | Amount)', 
    submittedDate: 'Submitted',
    status: 'Status',
    totalAmount: 'Total (₹)',
    Document: 'Proof', 
};

const ExpenseRequestDashboard = ({ userRole }) => { 
    const isTeacherRole = userRole.toLowerCase() === 'teacher'; 
    const isApprovalRole = (userRole.toLowerCase() === 'admin' || userRole.toLowerCase() === 'super admin'); 
    
    const isTeacherView = (isTeacherRole || isApprovalRole); 
    const currentTeacherId = CURRENT_TEACHER_CONTEXT.employeeId;

    const [expenses, setExpenses] = useState(initialExpenses);
    const [searchText, setSearchText] = useState('');
    
    // --- STATE FOR FILTERS ---
    const [activeFilters, setActiveFilters] = useState({
        status: 'All',
        institution: 'All',
        course: 'All',
        level: 'All',
        programme: 'All',
        batch: 'All',
        class: 'All',
    });

    const [selectedDateFilter, setSelectedDateFilter] = useState(''); 
    
    // --- STATE FOR DYNAMIC FORM ---
    const [isFormOpen, setIsFormOpen] = useState(false);
    const [formMode, setFormMode] = useState('creation'); // 'creation' or 'edition'
    const [formInitialData, setFormInitialData] = useState({});
    const [editingExpenseId, setEditingExpenseId] = useState(null);

    // --- CHECK: ARE ALL CONTEXT FILTERS SELECTED? ---
    const areContextFiltersSelected = useMemo(() => {
        const requiredKeys = ['institution', 'course', 'level', 'programme', 'batch', 'class'];
        return requiredKeys.every(key => activeFilters[key] && activeFilters[key] !== 'All');
    }, [activeFilters]);

    // --- CRUD Handlers ---

    // 1. OPEN FORM
    const handleOpenAddModal = () => {
        if (isTeacherRole && !areContextFiltersSelected) {
            alert("Please select Institution, Course, Level, Programme, Batch, and Class filters first.");
            return;
        }

        setFormInitialData({
            institution: activeFilters.institution,
            course: activeFilters.course,
            level: activeFilters.level,
            programme: activeFilters.programme,
            batch: activeFilters.batch,
            class: activeFilters.class,
            teacherName: CURRENT_TEACHER_CONTEXT.teacherName,
            employeeId: CURRENT_TEACHER_CONTEXT.employeeId,
            lineItems: [] 
        });

        setFormMode('creation');
        setEditingExpenseId(null);
        setIsFormOpen(true);
    };

    // 2. EDIT HANDLER
    const handleEditExpense = useCallback((row) => { 
        if (row.status === 'Pending') {
            const originalExpense = expenses.find(exp => exp.id === row.id);
            setFormInitialData(originalExpense);
            setEditingExpenseId(row.id);
            setFormMode('edition');
            setIsFormOpen(true);
        } else {
            alert(`Cannot edit expense ID ${row.id}. Only 'Pending' requests can be edited.`);
        }
    }, [expenses]);

    // 3. SAVE HANDLER (Calculates Total)
    const handleFormSubmit = (formData, mode) => {
        let calculatedTotal = 0;
        if (formData.lineItems && Array.isArray(formData.lineItems)) {
            calculatedTotal = formData.lineItems.reduce((sum, item) => {
                return sum + (parseFloat(item.amount) || 0);
            }, 0);
        }

        const expenseToSave = {
            ...formData,
            id: mode === 'creation' ? Date.now() : editingExpenseId,
            totalAmount: calculatedTotal.toString(),
            status: mode === 'creation' ? 'Pending' : formData.status,
            approvalDate: mode === 'creation' ? '-' : formData.approvalDate,
            submittedDate: mode === 'creation' 
                ? new Date().toLocaleDateString('en-GB', { day: '2-digit', month: '2-digit', year: 'numeric' })
                : formData.submittedDate,
            institution: formData.institution,
            course: formData.course,
            teacherName: formData.teacherName || CURRENT_TEACHER_CONTEXT.teacherName,
            employeeId: formData.employeeId || CURRENT_TEACHER_CONTEXT.employeeId,
        };

        if (mode === 'edition') {
            setExpenses(prev => prev.map(exp => (exp.id === expenseToSave.id ? expenseToSave : exp)));
        } else {
            setExpenses(prev => [expenseToSave, ...prev]);
        }
        
        setIsFormOpen(false);
    };

    const handleDeleteExpense = useCallback((row) => { 
        if (row.status !== 'Pending') {
             alert(`Cannot delete expense ID ${row.id}. Only 'Pending' requests can be deleted.`);
             return;
        }
        if (window.confirm(`Are you sure you want to DELETE expense ID ${row.id}?`)) {
            setExpenses(prev => prev.filter(expense => expense.id !== row.id));
        }
    }, []);

    const handleStatusChange = useCallback((id, newStatus) => {
        setExpenses(prev => prev.map(exp => {
            if (exp.id === id) {
                return { 
                    ...exp, 
                    status: newStatus,
                    approvalDate: new Date().toLocaleDateString('en-GB', { day: '2-digit', month: '2-digit', year: 'numeric' })
                };
            }
            return exp;
        }));
        alert(`Expense ID ${id} has been ${newStatus}.`);
    }, []);

    const handleHoldStatus = useCallback((rowOrId, newStatus) => {
        const id = typeof rowOrId === 'object' ? rowOrId.id : rowOrId;
        setExpenses(prev => prev.map(exp => (exp.id === id ? { ...exp, status: newStatus } : exp)));
    }, []);

    const handleFilterChange = useCallback((column, value) => {
        setActiveFilters(prev => ({ ...prev, [column]: value }));
    }, []);
    
    // --- Data Processing ---
    const allTeacherExpenses = useMemo(() => {
        return isTeacherView 
            ? expenses.filter(expense => expense.employeeId === currentTeacherId)
            : expenses; 
    }, [expenses, isTeacherView, currentTeacherId]);

    const filteredExpensesRaw = useMemo(() => {
        let filtered = allTeacherExpenses;

        Object.keys(activeFilters).forEach(key => {
            if (activeFilters[key] && activeFilters[key] !== 'All') {
                filtered = filtered.filter(item => item[key] === activeFilters[key]);
            }
        });
        
        if (selectedDateFilter) {
             filtered = filtered.filter(expense => {
                if (!expense.submittedDate) return false;
                const [day, month, year] = expense.submittedDate.split('-');
                return `${year}-${month}-${day}` === selectedDateFilter;
             });
        }

        if (searchText) {
            const searchLower = searchText.toLowerCase();
            filtered = filtered.filter(expense => {
                const purposeMatch = expense.lineItems && expense.lineItems.some(item => 
                    item.purpose.toLowerCase().includes(searchLower)
                );
                return (
                    expense.teacherName.toLowerCase().includes(searchLower) ||
                    expense.employeeId.toLowerCase().includes(searchLower) ||
                    purposeMatch
                );
            });
        }
        
        return filtered;
    }, [allTeacherExpenses, activeFilters, selectedDateFilter, searchText]); 
    
    
    const transformedTableData = useMemo(() => {
        return filteredExpensesRaw.map(expense => {
            const lineItemPurposes = (
                <div className="EXP_line-items-cell">
                    {expense.lineItems && expense.lineItems.map((item, index) => (
                        <div key={index} className="EXP_line-item-row" style={{ display: 'flex', justifyContent: 'space-between', padding: '3px 0', fontSize:'11px', borderBottom:'1px dashed #eee'}}>
                            <span style={{ flex: 1.5 }}>{item.purpose}</span>
                            <span style={{ flex: 1, color:'#666' }}>{item.start_date}</span>
                            <span style={{ flex: 1, textAlign: 'right', fontWeight: 'bold' }}>₹{item.amount}</span>
                        </div>
                    ))}
                </div>
            );

            return {
                ...expense,
                lineItemPurposes: lineItemPurposes, 
                totalAmount: `₹${Number(expense.totalAmount).toLocaleString()}`,
                Document: ( 
                    <button className="DT_action-btn DT_view-doc" title="View Document" style={{color: '#2196F3'}}>
                        <FaEye size={16} />
                    </button>
                ),
                approved_status: expense.status, 
            };
        });
    }, [filteredExpensesRaw]);


    // --- 4. DYNAMIC FORM CONFIGURATION ---
    const getFormFields = () => {
        return [
            // --- CONTEXT FIELDS (Read-only) ---
            { name: 'institution', label: 'Institution', type: 'text-enter', readOnly: true, fullWidth: false },
            { name: 'course', label: 'Course', type: 'text-enter', readOnly: true, fullWidth: false },
            { name: 'level', label: 'Level', type: 'text-enter', readOnly: true, fullWidth: false },
            { name: 'programme', label: 'Programme', type: 'text-enter', readOnly: true, fullWidth: false },
            { name: 'batch', label: 'Batch', type: 'text-enter', readOnly: true, fullWidth: false },
            { name: 'class', label: 'Class', type: 'text-enter', readOnly: true, fullWidth: false },

            // --- REPEATER GROUP ---
            { 
                name: 'lineItems', 
                label: 'Expense Details', 
                type: 'repeater-group', 
                fullWidth: true,
                required: true,
                descriptionText: "Add specific expense items.",
                subFields: [
                    { 
                        name: 'purpose', 
                        label: 'Purpose', 
                        type: 'single-select', 
                        options: COMMON_PURPOSES.map(p => ({ label: p, value: p })), 
                        placeholder: 'Select Purpose', 
                        width: '30%' 
                    },
                    { 
                        name: 'start_date', 
                        label: 'Start Date', 
                        type: 'date', 
                        placeholder: 'Select Date', 
                        width: '20%' 
                    },
                    { 
                        name: 'end_date', 
                        label: 'End Date', 
                        type: 'date', 
                        placeholder: 'Select Date', 
                        width: '20%' 
                    },
                    { 
                        name: 'amount', 
                        label: 'Amount (₹)', 
                        type: 'number', 
                        placeholder: '0', 
                        width: '20%' 
                    }
                ]
            },
            // --- DESCRIPTION ---
            { name: 'description', label: 'Description / Notes', type: 'text-enter', fullWidth: true },
            // --- PROOF UPLOAD ---
            { 
                name: 'Document', 
                label: 'Proof Document (PDF)', 
                type: 'file-upload', 
                required: true, 
                fullWidth: true,
                fileUploadLimit: 2 * 1024 * 1024, 
                hintText: "Upload PDF Invoice/Receipt. Max size 2MB."
            }
        ];
    };

    // --- 5. FILTER DEFINITIONS ---
    const expenseFilterDefinitions = {
        institution: [{value: 'All', label: 'All Institutions'}, ...OPTION_SETS.institution],
        course: [{value: 'All', label: 'All Courses'}, ...OPTION_SETS.course],
        level: [{value: 'All', label: 'All Levels'}, ...OPTION_SETS.level],
        programme: [{value: 'All', label: 'All Programmes'}, ...OPTION_SETS.programme],
        batch: [{value: 'All', label: 'All Batches'}, ...OPTION_SETS.batch],
        class: [{value: 'All', label: 'All Classes'}, ...OPTION_SETS.class],
        status: [
            { value: 'All', label: 'All Statuses' },
            { value: 'Pending', label: 'Pending' },
            { value: 'Approved', label: 'Approved' },
            { value: 'Rejected', label: 'Rejected' },
            { value: 'OnHolded', label: 'On Hold' }, 
        ]
    };

    const summaryData = useMemo(() => {
        const pendingCount = allTeacherExpenses.filter(exp => exp.status === 'Pending').length;
        const totalApprovedAmount = allTeacherExpenses
            .filter(exp => exp.status === 'Approved')
            .reduce((total, exp) => total + currencyToNumber(exp.totalAmount), 0);
        const formattedTotalApprovedAmount = `₹${totalApprovedAmount.toLocaleString('en-IN', { maximumFractionDigits: 0 })}`;
        return { pendingCount, totalApprovedAmount: formattedTotalApprovedAmount, };
    }, [allTeacherExpenses]);


    const actionProps = {};
    if (isTeacherRole) {
        actionProps.onEdit = handleEditExpense;
        actionProps.onDelete = handleDeleteExpense;
    } else if (isApprovalRole) {
        actionProps.onStatusChange = handleStatusChange;
        actionProps.onHold = handleHoldStatus; 
    }

    // --- LOGIC: DETERMINE IF ADD BUTTON SHOULD BE VISIBLE ---
    // If Teacher: Show only if all context filters are selected.
    // If Admin/Super Admin: Always show
    const canAddNew = isTeacherRole ? areContextFiltersSelected : true;

    return (
        <div className="EXP_approval-dashboard">
            <h1 className="EXP_header">Expenses</h1>
            
            <div className="EXP_summary-cards-row">
                <div className="EXP_summary-card EXP_pending-card">
                    <div className="EXP_card-title">Pending Requests</div>
                    <div className="EXP_card-value EXP_pending-value">{summaryData.pendingCount}</div>
                </div>
                <div className="EXP_summary-card EXP_approved-card">
                    <div className="EXP_card-title">Total Approved Expenses</div>
                    <div className="EXP_card-value EXP_approved-value">{summaryData.totalApprovedAmount}</div>
                </div>
                <div className="EXP_summary-card EXP_total-card">
                    <div className="EXP_card-title">Total Requests Submitted</div>
                    <div className="EXP_card-value EXP_total-value">{allTeacherExpenses.length}</div>
                </div>
            </div>
            
            <hr className='EXP_summary-separator' />

                <DynamicTable
                    data={transformedTableData}
                    columnOrder={EXPENSE_COLUMN_ORDER}
                    columnDisplayNameMap={columnDisplayNameMap}
                    title='Expense Requests'
                    userRole ={userRole}
                    
                    {...actionProps}
                    
                    // --- Filters and Search ---
                    onSearch={setSearchText} 
                    filterDefinitions={expenseFilterDefinitions}
                    activeFilters={activeFilters}
                    onFilterChange={handleFilterChange}
                   
                    // --- Date Picker Props ---
                    showDateFilter={true} 
                    activeDateFilter={selectedDateFilter} 
                    onDateChange={setSelectedDateFilter} 

                    // --- ADD NEW BUTTON LOGIC ---
                    onAddNew={userRole === 'Teacher' ? handleOpenAddModal : undefined}

                    add_new_button_label={'Add Expense Request'}
                    
                    customDescription={'Filters for Institution, Course, Batch, etc. (Required for adding new requests)'}
                    pillColumns={['status']} 
                />

            <DynamicForm 
                isOpen={isFormOpen}
                mode={formMode}
                fieldsConfig={getFormFields()}
                initialData={formInitialData}
                onClose={() => setIsFormOpen(false)}
                onSubmit={handleFormSubmit}
            />
        </div>
    );
};

export default ExpenseRequestDashboard;