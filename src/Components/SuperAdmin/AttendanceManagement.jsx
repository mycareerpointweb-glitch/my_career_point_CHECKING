import React, { useState, useMemo, useCallback, use } from 'react';
import "../../Styles/SuperAdmin/AttendanceManagement.css";
import DynamicTable from "../Reusable/DynamicTable";
import DynamicForm from "../Reusable/DynamicForm"; 

// --- STATIC DATA AND CONSTANTS ---
const INSTITUTES_DATA = new Map([
    ['CLG_ID001', 'The Institute of Chartered Accountants of India'],
    ['CLG_ID002', 'The Institute of Cost Accountants of India'],
    ['CLG_ID003', 'The Chartered Institute of Management Accountants'],
    ['CLG_ID004', 'The Institute of Company Secretaries of India'],
    ['CLG_ID005', 'American Institute of Certified Public Accountants']
]);
const COURSES_DATA = new Map([
    ['CS_ID001', 'Chartered Accountant (CA)'],
    ['CS_ID002', 'Cost Management Accountant (CMA)'],
    ['CS_ID003', 'Associate Cost and Management Accountant (ACMA)']
]);
const COURSES_LEVELS_DATA = new Map([
    ['CSL_ID001', 'Foundation'],
    ['CSL_ID002', 'Intermediate'],
    ['CSL_ID003', 'Final']
]);
const Programme_DATA = new Map([
    ['PKG_ID001', 'Junior Pack'],
    ['PKG_ID002', 'Sure Pass'],
    ['PKG_ID003', 'Remastered Pack']
]);
const BATCHES_DATA = new Map([
    ['BCH_ID001', 'CA-Foundation-Surepass-Apr'],
    ['BCH_ID002', 'CMA-Foundation-Surepass-Apr'],
    ['BCH_ID003', 'CA-Intermediate-Surepass-Apr'],
    ['BCH_ID004', 'CMA-Final-Surepass-Apr'],
    ['BCH_ID005', 'CA-Foundation-Remastered pack-Apr'],
]);
const CLASSES_DATA = new Map([
    ['CLS_ID001', 'CLASS A'],
    ['CLS_ID002', 'CLASS B'],
    ['CLS_ID003', 'CLASS C'],
    ['CLS_ID004', 'CLASS D']
]);

// --- INITIAL STUDENT DATA (Used to initialize State) ---
const INITIAL_STUDENT_DATA = [
    {
      name: "Aarav Sharma", rollno: 1001, institute: "The Institute of Chartered Accountants of India", institute_id: "CLG_ID001", course: "Chartered Accountant (CA)", course_id: "CS_ID001", level: "Intermediate", level_id: "CSL_ID002", package: "Sure Pass", package_id: "PKG_ID002", batch: "CA-Intermediate-Surepass-Apr", batch_id: "BCH_ID003", class: "CLASS B", class_id: "CLS_ID002", attendance: [
        { date: "2025-11-02", status: "P" }, { date: "2025-10-19", status: "A" }, { date: "2025-10-18", status: "P" }, { date: "2025-10-17", status: "P" }, { date: "2025-10-16", status: "P" }, { date: "2025-10-15", status: "A" }, { date: "2025-10-14", status: "P" }, { date: "2025-10-13", status: "P" }, { date: "2025-10-12", status: "P" }, { date: "2025-10-11", status: "P" }, { date: "2025-10-10", status: "A" }, { date: "2025-10-09", status: "P" }, { date: "2025-10-08", status: "P" }, { date: "2025-10-07", status: "P" }, { date: "2025-10-06", status: "P" }, { date: "2025-10-05", status: "P" }, { date: "2025-10-04", status: "A" }, { date: "2025-10-03", status: "P" }, { date: "2025-10-02", status: "P" }, { date: "2025-10-01", status: "A" }
      ]
    },
];

const getAllAttendanceDates = (data) => {
    const dates = new Set();
    data.forEach(student => {
        student.attendance.forEach(record => {
            dates.add(record.date);
        });
    });
    return Array.from(dates).sort((a, b) => b.localeCompare(a));
};

// --- COLUMN DEFINITIONS ---
const FIXED_INFO_COLUMNS = ['rollno', 'name', 'batch'];
const DISPLAY_AT_FIXED_RIGHT = ['actions']; 

const generateOptionsForColumn = (data, columnName, mapData) => {
    const uniqueValues = Array.from(new Set(data.map(item => item[columnName])));
    const options = uniqueValues.filter(Boolean).sort((a, b) => a.localeCompare(b)).map(value => ({ value, label: value }));
    return [{ value: '', label: `All ${columnName.charAt(0).toUpperCase() + columnName.slice(1)}` }, ...options];
};

const getDateNDaysAgo = (dateStr, days) => {
    const date = new Date(dateStr);
    date.setDate(date.getDate() - (days - 1));
    return date.toISOString().split('T')[0];
};

const AttendanceManagement = ({ userRole }) => {

    console.log("User Role in AttendanceManagement:", userRole);
    // 1. DATA STATE
    const [attendanceData, setAttendanceData] = useState(INITIAL_STUDENT_DATA);
    const [searchQuery, setSearchQuery] = useState('');
    
    // 2. DATE RANGE STATE
    const [dateRange, setDateRange] = useState({ from: '', to: '' });

    // 3. INLINE EDITING STATE
    const [editingId, setEditingId] = useState(null);

    // 4. FILTER STATE
    const [activeFilters, setActiveFilters] = useState({
        course: '', institute: '', level: '', package: '', batch: '', class: '',
    });

    // 5. FORM STATE
    const [isFormOpen, setIsFormOpen] = useState(false);

    // 6. CALCULATE DATES BASED ON CURRENT DATA
    const allDates = useMemo(() => getAllAttendanceDates(attendanceData), [attendanceData]);

    const displayedDates = useMemo(() => {
        if (allDates.length === 0) return [];
        if (dateRange.from && dateRange.to) {
             const from = dateRange.from;
             const to = dateRange.to;
             return allDates.filter(date => date >= from && date <= to);
        }
        const newestDate = allDates[0]; 
        const startDate = getDateNDaysAgo(newestDate, 30);
        return allDates.filter(date => date >= startDate && date <= newestDate);
    }, [dateRange, allDates]); 

    const ATTENDANCE_COLUMN_ORDER = useMemo(() => {
        return [...FIXED_INFO_COLUMNS, ...displayedDates];
    }, [displayedDates]);

    const columnDisplayNameMap = useMemo(() => {
        const fixedDisplayNames = { rollno: 'Roll No', name: 'Student Name', batch: 'Batch' };
        const dateDisplayNames = displayedDates.reduce((acc, dateKey) => {
            const day = dateKey.slice(-2); 
            acc[dateKey] = day; 
            return acc;
        }, {});
        return { ...fixedDisplayNames, ...dateDisplayNames };
    }, [displayedDates]);

    // --- CHECK IF ALL REQUIRED FILTERS ARE SELECTED ---
    const areAllFiltersSelected = useMemo(() => {
        const requiredKeys = ['institute', 'course', 'level', 'package', 'batch', 'class'];
        
        // Ensure every required key has a value and that value is NOT an empty string (which represents "All")
        return requiredKeys.every(key => {
            const val = activeFilters[key];
            return val && val !== '';
        });
    }, [activeFilters]);

    // --- HANDLERS ---
    const handleDateRangeChange = useCallback((type, value) => {
        setDateRange(prev => ({ ...prev, [type]: value }));
    }, []);

    const handleFilterChange = useCallback((column, value) => {
        setActiveFilters(prev => ({ ...prev, [column]: value }));
    }, []);
    
    const handleSearchChange = useCallback((query) => {
        setSearchQuery(query);
    }, []);

    const handleEditClick = (row) => {
        setEditingId(row.rollno); 
    };

    const handleInputChange = (rowId, columnKey, newValue) => {
        setAttendanceData(prevData => prevData.map(student => {
            if (student.rollno === rowId) {
                const isDateColumn = /^\d{4}-\d{2}-\d{2}$/.test(columnKey);
                if (isDateColumn) {
                    const updatedAttendance = student.attendance.map(record => {
                        if (record.date === columnKey) {
                            return { ...record, status: newValue };
                        }
                        return record;
                    });
                    const dateExists = student.attendance.some(r => r.date === columnKey);
                    if (!dateExists) {
                        updatedAttendance.push({ date: columnKey, status: newValue });
                    }
                    return { ...student, attendance: updatedAttendance };
                } else {
                    return { ...student, [columnKey]: newValue };
                }
            }
            return student;
        }));
    };

    const handleSaveEdit = (row) => {
        console.log("Saving changes for row ID:", row.rollno);
        setEditingId(null); 
    };

    const handleCancelEdit = (row) => {
        setEditingId(null); 
    };

    // --- FORM HANDLERS ---

    const handleAddNew = () => {
        // Double check for safety, though button shouldn't appear if false
        if (!areAllFiltersSelected) return;
        setIsFormOpen(true);
    };

    const handleFormSubmit = (formData, mode) => {
        console.log("Timetable Submitted:", formData);
        alert("Timetable added successfully! (Check console for data)");
        // API call would go here
    };

    // --- FORM CONFIGURATION ---
    const formFields = [
        { name: 'institute', label: 'Institute', type: 'text-enter', readOnly: true, required: true },
        { name: 'course', label: 'Course', type: 'text-enter', readOnly: true, required: true },
        { name: 'level', label: 'Level', type: 'text-enter', readOnly: true, required: true },
        { name: 'package', label: 'Programme', type: 'text-enter', readOnly: true, required: true },
        { name: 'batch', label: 'Batch', type: 'text-enter', readOnly: true, required: true },
        { name: 'class', label: 'Class', type: 'text-enter', readOnly: true, required: true },
        
        { name: 'timetable_name', label: 'Timetable Name', type: 'text-enter', required: true, fullWidth: true },
        { name: 'uploaded_by', label: 'Uploaded By', type: 'text-enter', required: true },
        { 
            name: 'is_downloadable', 
            label: 'Downloadable', 
            type: 'single-select', 
            options: [{label: 'Yes', value: 'Yes'}, {label: 'No', value: 'No'}],
            required: true 
        },
        { 
            name: 'file', 
            label: 'Timetable File', 
            type: 'file-upload', 
            fileUploadLimit: 2 * 1024 * 1024, // 2MB
            required: true,
            fullWidth: true,
            hintText: 'Max file size: 2MB'
        },
        { name: 'description', label: 'Description', type: 'text-enter', fullWidth: true },
    ];

    // Prepare initial data based on selected filters (safe to access here as button only appears when these exist)
    const initialFormData = {
        institute: activeFilters.institute,
        course: activeFilters.course,
        level: activeFilters.level,
        package: activeFilters.package,
        batch: activeFilters.batch,
        class: activeFilters.class,
        uploaded_by: 'Admin',
        is_downloadable: 'Yes'
    };

    // --- FILTER DEFINITIONS ---
    const attendanceFilterDefinitions = useMemo(() => {
        return {
            course: generateOptionsForColumn(attendanceData, 'course', COURSES_DATA),
            institute: generateOptionsForColumn(attendanceData, 'institute', INSTITUTES_DATA),
            level: generateOptionsForColumn(attendanceData, 'level', COURSES_LEVELS_DATA),
            package: generateOptionsForColumn(attendanceData, 'package', Programme_DATA),
            batch: generateOptionsForColumn(attendanceData, 'batch', BATCHES_DATA),
            class: generateOptionsForColumn(attendanceData, 'class', CLASSES_DATA),
        };
    }, [attendanceData]);
    
    // Process Data for Table Display
    const getFilteredAndDailyAttendanceData = useMemo(() => {
        let data = attendanceData; 
        const standardFilterKeys = ['course', 'institute', 'level', 'package', 'batch', 'class'];
        
        standardFilterKeys.forEach(key => {
            if (activeFilters[key]) data = data.filter(student => student[key] === activeFilters[key]);
        });

        if (searchQuery) {
            const query = searchQuery.toLowerCase();
            data = data.filter(student => student.name.toLowerCase().includes(query) || String(student.rollno).includes(query));
        }
        
        return data.map(student => {
            const transformedStudent = { ...student };
            const attendanceMap = new Map(student.attendance.map(a => [a.date, a.status]));
            displayedDates.forEach(date => {
                transformedStudent[date] = attendanceMap.get(date) || 'N/A';
            });
            return transformedStudent;
        });
    }, [attendanceData, activeFilters, searchQuery, displayedDates]); 

    const sampleExcelPath = "/assets/sample_formats/attendance_import_format.xlsx";
   

    return (
        <div className="atm_wrapper"> 
            <div className='title-and-export-row'>
                <h1 className="atm_section-title">Student Attendance Management</h1>
            </div>

            <div className="attendance-table-container"> 
                <DynamicTable
                    data={getFilteredAndDailyAttendanceData}
                    columnOrder={ATTENDANCE_COLUMN_ORDER} 
                    columnDisplayNameMap={columnDisplayNameMap} 
                    title='Attendance' 
                    userRole={userRole}
                    
                    displayAtFixed={DISPLAY_AT_FIXED_RIGHT} 
                    onExcelFormat={userRole === "Super Admin" || userRole === "Admin" ? sampleExcelPath : null}
                    showDateRangeFilter={true} 
                    dateRange={dateRange}
                    onDateRangeChange={handleDateRangeChange}
                    onEdit={userRole === "Super Admin" || userRole === "Admin" ? handleEditClick : null}       
                    editingRowId={editingId}    
                    customDescription={"** For uploading marks you have to select all the filters appropriately **"}   
                    onSaveEdit={handleSaveEdit}    
                    onCancelEdit={handleCancelEdit}
                                              
                                                    onInputChange={handleInputChange}
                    filterDefinitions={attendanceFilterDefinitions}
                    activeFilters={activeFilters}
                    onFilterChange={handleFilterChange}
                    onSearch={handleSearchChange}
                    searchQuery={searchQuery}
                    
                    // Conditionally pass onAddNew only if ALL specific filters are selected
                    onAddNew={areAllFiltersSelected ? handleAddNew : undefined}
                />
            </div>

            {/* --- DYNAMIC FORM FOR ADDING TIMETABLE --- */}
            <DynamicForm 
                isOpen={isFormOpen}
                mode="creation"
                fieldsConfig={formFields}
                initialData={initialFormData}
                onClose={() => setIsFormOpen(false)}
                onSubmit={handleFormSubmit}
            />
        </div>
    );
};

export default AttendanceManagement;