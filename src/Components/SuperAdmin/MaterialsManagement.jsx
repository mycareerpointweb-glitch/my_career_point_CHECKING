import "../../Styles/SuperAdmin/MaterialsManagement.css"; 
import CardSlider from "../Reusable/CardSlider";
import DynamicTable from "../Reusable/DynamicTable";
import DynamicForm from "../Reusable/DynamicForm"; 
import React, { useState, useEffect, useRef } from "react";
import { 
    FiSearch, FiX, FiTrash2, FiList, FiGrid, 
    FiAlertTriangle, FiBookOpen, FiUser, FiLink, FiFile, FiLayers
} from "react-icons/fi"; 
import { jsPDF } from "jspdf"; 

// --- STATIC DATA ---
const MATERIALS_TYPE_DATA = new Map([
    ['MAT_ID001', 'MCP-Materials'],
    ['MAT_ID002', 'MCP-Notes'],
    ['MAT_ID003', 'Class-Notes'], 
    ['MAT_ID004', 'Tasks']        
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
    ['PKG_ID001', 'surepass'],
    ['PKG_ID002', 'juniore pack'],
    ['PKG_ID003', 'remastered pack']
]);
const BATCHES_DATA = new Map([
    ['BTCH_ID001', 'ca-foundation-surepass-apr'],
    ['BTCH_ID002', 'ca-intermediate-remastered-oct'],
    ['BTCH_ID003', 'ca-final-juniore-jan']
]);
const CLASSES_DATA = new Map([
    ['CLS_ID001', 'a'],
    ['CLS_ID002', 'b'],
    ['CLS_ID003', 'c']
]);

const SUBJECTS_DATA = new Map([
    ['CA101', 'Financial Accounting'],
    ['CA102', 'Cost Accounting'],
    ['CA103', 'Business Law and Ethics'],
    ['CA104', 'Taxation – Direct and Indirect'],
    ['CA105', 'Auditing and Assurance'],
    ['CA106', 'Financial Management'],
    ['CA107', 'Corporate Accounting'],
    ['CA108', 'Management Information Systems'],
    ['CA109', 'Economics for Finance'],
    ['CA110', 'Strategic Management']
]);

const CLASS_NOTES = [
    {
        "material_id": "MAT001",
        "material_type_id": "MAT_ID003", 
        "material_name": "CA101 - Fin Acc Q&A Set 1",
        "size_kb": 512,
        "uploded_date": "2025-10-12",
        "uploaded_by": "Mr. Ramesh Krishnan",
        "subject_code": "CA101",
        "status": "Pending", 
        "date_status_change": "2025-10-13",
        "institute_name": "MACP Academy",
        "institute_id": "INST001",
        "course": COURSES_DATA.get('CS_ID001'), 
        "course_id": 'CS_ID001',
        "course_level": COURSES_LEVELS_DATA.get('CSL_ID001'),
        "course_level_id": 'CSL_ID001',
        "package": "surepass",
        "batch": "ca-foundation-surepass-apr",
        "class": "a",
        "start_date": "2025-10-12",
        "end_date": "2026-10-12",
        "is_downloadable": "Yes"
    },
];

const TASKS_DATA = [
    {
        "material_id": "TSK001",
        "material_type_id": "MAT_ID004",
        "material_name": "CA101 - Week 1 Assignment",
        "size_kb": null,
        "uploded_date": "2025-10-10",
        "uploaded_by": "Mr. Ramesh Krishnan",
        "subject_code": "CA101",
        "status": "Pending", 
        "date_status_change": "2025-10-11",
        "institute_name": "MACP Academy",
        "institute_id": "INST001",
        "course": COURSES_DATA.get('CS_ID001'), 
        "course_id": 'CS_ID001',
        "course_level": COURSES_LEVELS_DATA.get('CSL_ID001'),
        "course_level_id": 'CSL_ID001',
        "package": "surepass",
        "batch": "ca-foundation-surepass-apr",
        "class": "a",
        "start_date": "2025-10-10",
        "end_date": "2025-10-20",
        "is_downloadable": "Yes"
    }
];

const INITIAL_MACP_MATERIALS_DATA= [
    { 
        "material_id": "MAT006", 
        "material_name": "MACP M001 - Fin Acc Overview", 
        "size_kb": 4096, 
        "uploded_date":"2025-11-01", 
        "uploaded_by": "MACP Content Team", 
        "subject_code": "CA101", 
        "status": "Approved", 
        "date_status_change": "2025-11-01",
        "course_id": "CS_ID001", 
        "course": "Chartered Accountant (CA)", 
        "course_level_id": "CSL_ID001", 
        "course_level": "Foundation",
        "start_date": "2025-11-01",
        "end_date": "2026-11-01",
        "is_downloadable": "Yes"
    }
];

// --- Confirmation Modal ---
const ConfirmationModal = ({ isOpen, title, message, onConfirm, onCancel }) => {
    if (!isOpen) return null;
    
    return (
        <div className="mm_model-overlay active">
            <div className="mm_confirm-modal-content">
                <div className="mm_confirm-modal-header">
                    <h2>{title}</h2>
                    <button className="mm_model-close-btn" onClick={onCancel}>
                        <FiX />
                    </button>
                </div>
                <div className="mm_confirm-modal-body">
                    <FiAlertTriangle size={36} className="mm_confirm-icon" />
                    <p>{message}</p>
                </div>
                <div className="mm_modal-actions">
                    <button type="button" className="mm_btn-outline" onClick={onCancel}>
                        Cancel
                    </button>
                    <button type="button" className="mm_btn-danger" onClick={onConfirm}>
                        <FiTrash2 /> Delete
                    </button>
                </div>
            </div>
        </div>
    );
};

// --- Main Component: MaterialManagement ---
const MaterialManagement = ({ userRole, userName="anush" }) => {

    console.log("Material Management - User Role:", userRole);
    
    // --- State Hooks for Selection ---
    const [selectedMaterialType, setSelectedMaterialType] = useState(null);

    // --- State Hook for Search Query ---
    const [searchQuery, setSearchQuery] = useState('');
    
    // --- State Hooks for Material Management ---
    const [materialsData, setMaterialsData] = useState(INITIAL_MACP_MATERIALS_DATA);
    const [classNotesData, setClassNotesData] = useState([...CLASS_NOTES, ...TASKS_DATA]); 
    
    // --- Dynamic Form State ---
    const [isFormOpen, setIsFormOpen] = useState(false);
    const [formMode, setFormMode] = useState('creation'); 
    const [currentFormData, setCurrentFormData] = useState({});

    // --- Delete Modal State ---
    const [isConfirmModalOpen, setIsConfirmModalOpen] = useState(false);
    const [deleteCandidateId, setDeleteCandidateId] = useState(null);
    const [deleteSource, setDeleteSource] = useState(null); 
    
    // ACTIVE FILTERS
    const [activeFilters, setActiveFilters] = useState({
        status: '',
        subject_code: '',
        institute_name: '',
        course: '',          
        course_level: '',    
        package: '',
        batch: '',
        'class': ''
    }); 
    
    // REF for the final content section
    const materialListRef = useRef(null); 

    // Identify Specific Types
    const isClassNotesOrTasksType = selectedMaterialType?.id === 'MAT_ID003' || selectedMaterialType?.id === 'MAT_ID004';
    // MCP Materials or MCP Notes
    const isMACPType = selectedMaterialType?.id === 'MAT_ID001' || selectedMaterialType?.id === 'MAT_ID002';
    
    const showMACPTableSection = selectedMaterialType && !isClassNotesOrTasksType;
    const showClassNotesTableSection = isClassNotesOrTasksType;

    // --- LOGIC FOR BUTTON VISIBILITY & DESCRIPTIONS ---
    
    // Helper booleans for Roles
    const isAdminOrSuper = userRole === 'Super Admin' || userRole === 'Admin';
    const isTeacher = userRole === 'Teacher';

    // 1. MACP Add Button Logic (MCP-Materials / MCP-Notes)
    // - Only for Super Admin / Admin
    // - Must select Course, Level, Subject
    const shouldShowMACPAdd = isAdminOrSuper && isMACPType && 
                              activeFilters.course && 
                              activeFilters.course_level && 
                              activeFilters.subject_code;

    // 2. Class Notes/Tasks Add Button Logic
    // - Only for Teacher
    // - Must select Institute, Course, Level, Package, Batch, Class, Subject
    const shouldShowClassNotesAdd = isTeacher && isClassNotesOrTasksType &&
        activeFilters.institute_name && 
        activeFilters.course && 
        activeFilters.course_level && 
        activeFilters.package && 
        activeFilters.batch && 
        activeFilters['class'] && 
        activeFilters.subject_code;

    // Scroll to Top on Page Load
    useEffect(() => {
        window.scrollTo({ top: 0, left: 0, behavior: 'smooth' });
    }, []);

    const scrollToListSection = () => {
        const executeScroll = () => {
            if (materialListRef.current) {
                materialListRef.current.scrollIntoView({ 
                    behavior: 'smooth', 
                    block: 'center' 
                });
            }
        };
        requestAnimationFrame(() => {
            setTimeout(executeScroll, 100); 
        });
    };
    
    useEffect(() => {
        if (selectedMaterialType) {
            scrollToListSection();
        }
    }, [selectedMaterialType]);
    

    // --- Handlers for Card Selection ---
    const handleMaterialTypeSelect = (typeOrId) => {
        let type = typeOrId;

        if (typeof typeOrId === 'string') {
            const name = MATERIALS_TYPE_DATA.get(typeOrId);
            if (!name) return;
            type = { id: typeOrId, name };
        } else if (!typeOrId || !typeOrId.id) {
            type = null;
        }

        if (!type) {
            setSelectedMaterialType(null);
        } else if (selectedMaterialType && selectedMaterialType.id === type.id) {
            setSelectedMaterialType(null); 
        } else {
            setSelectedMaterialType(type); 
        }
        
        setSearchQuery(''); 
        setActiveFilters({ status: '', subject_code: '', institute_name: '', course: '', course_level: '', package: '', batch: '', 'class': '' });
    };
    
    const handleFilterChange = (column, value) => {
        setActiveFilters(prev => ({
            ...prev,
            [column]: value
        }));
    };

    // Helper to generate options
    const generateOptionsForColumn = (data, columnKey, allLabel) => {
        const uniqueValues = new Set(data.map(item => item[columnKey]).filter(Boolean));
        const options = Array.from(uniqueValues).sort().map(value => ({ label: value, value: value }));
        options.unshift({ label: allLabel, value: '' }); 
        return options;
    };
    
    const generateOptionsFromMap = (mapData, allLabel) => {
         const options = Array.from(mapData.entries()).map(([id, name]) => ({
             label: name,
             value: id
         }));
         options.unshift({ label: allLabel, value: '' });
         return options;
    };

    // --- Dynamic Filter Options ---
    const subjectOptions = Array.from(SUBJECTS_DATA.entries())
        .map(([id, name]) => ({ label: `${id} - ${name}`, value: id }));
    subjectOptions.unshift({ label: 'All Subjects', value: '' });

    const courseOptions = generateOptionsFromMap(COURSES_DATA, 'All Courses');
    const levelOptions = generateOptionsFromMap(COURSES_LEVELS_DATA, 'All Levels');

    const classNotesInstituteOptions = generateOptionsForColumn(classNotesData, 'institute_name', 'All Institutes');
    const classNotesPackageOptions = generateOptionsForColumn(classNotesData, 'package', 'All Programme');
    const classNotesBatchOptions = generateOptionsForColumn(classNotesData, 'batch', 'All Batches');
    const classNotesClassOptions = generateOptionsForColumn(classNotesData, 'class', 'All Classes');

    // Filter Definitions
    const classNotesFilterDefinitions = {
        status: generateOptionsForColumn(classNotesData, 'status', 'All Statuses'), 
        subject_code: subjectOptions, 
        institute_name: classNotesInstituteOptions,
        course: generateOptionsForColumn(classNotesData, 'course_id', 'All Courses'),
        course_level: generateOptionsForColumn(classNotesData, 'course_level_id', 'All Levels'), 
        package: classNotesPackageOptions,
        batch: classNotesBatchOptions,
        'class': classNotesClassOptions,
    };

    const macpFilterDefinitions = {
        // REMOVED STATUS FILTER FROM HERE AS REQUESTED for MCP
         subject_code: subjectOptions,
         course: courseOptions,
         course_level: levelOptions
    };

    const handleSearchChange = (query) => {
        setSearchQuery(query);
    };

    // --- Data Filtering Logic ---
    const getFilteredClassNotesData = () => {
        if (!isClassNotesOrTasksType) return []; 
        let data = classNotesData;

        if (selectedMaterialType && selectedMaterialType.id) {
             data = data.filter(material => material.material_type_id === selectedMaterialType.id);
        }

        Object.keys(activeFilters).forEach(key => {
            const filterValue = activeFilters[key];
            if (filterValue) {
                if (key === 'course') {
                    data = data.filter(m => m.course_id === filterValue);
                } else if (key === 'course_level') {
                    data = data.filter(m => m.course_level_id === filterValue);
                } else {
                    data = data.filter(material => material[key] === filterValue);
                }
            }
        });

        if (searchQuery) {
            const query = searchQuery.toLowerCase();
            data = data.filter(material => 
                material.material_name.toLowerCase().includes(query) ||
                material.material_id.toLowerCase().includes(query) ||
                material.uploaded_by.toLowerCase().includes(query)
            );
        }

        // --- SORTING LOGIC FOR "ON HOLD" ---
        return sortDataWithOnHoldLast(data);
    };

    // Helper: Sort function to move 'OnHolded' to bottom
    const sortDataWithOnHoldLast = (data) => {
        return [...data].sort((a, b) => {
            const aIsHold = a.status === 'OnHolded';
            const bIsHold = b.status === 'OnHolded';
            
            if (aIsHold && !bIsHold) return 1; 
            if (!aIsHold && bIsHold) return -1; 
            return 0; 
        });
    };
    
    const getFilteredMACPData = () => {
         if (!showMACPTableSection) return []; 
        let data = materialsData;
        
        const subjectCodeFilter = activeFilters.subject_code; 
        const statusFilter = activeFilters.status; // Still check state, but filter won't be in UI
        const courseFilter = activeFilters.course; 
        const levelFilter = activeFilters.course_level; 

        if (subjectCodeFilter) data = data.filter(material => material.subject_code === subjectCodeFilter);
        if (statusFilter) data = data.filter(material => material.status === statusFilter);
        if (courseFilter) data = data.filter(material => material.course_id === courseFilter);
        if (levelFilter) data = data.filter(material => material.course_level_id === levelFilter);

        if (!searchQuery) return data;
        const query = searchQuery.toLowerCase();
        return data.filter(material => 
            material.material_name.toLowerCase().includes(query) ||
            material.material_id.toLowerCase().includes(query) ||
            material.uploaded_by.toLowerCase().includes(query)
        );
    }
    
    const finalMACPData = getFilteredMACPData();
    const finalClassNotesData = getFilteredClassNotesData();


    // --- Handler for Material Status Change (Approve/Reject) ---
    const handleMaterialStatusChange = (materialId, newStatus) => {
        const currentDate = new Date().toISOString().split('T')[0];
        const idToUpdate = (typeof materialId === 'object' && materialId !== null) ? materialId.material_id : materialId;

        if (isClassNotesOrTasksType) {
            setClassNotesData(prev => prev.map(m => 
                m.material_id === idToUpdate ? { ...m, status: newStatus, date_status_change: currentDate } : m
            ));
        } else {
             setMaterialsData(prev => prev.map(m => 
                m.material_id === idToUpdate ? { ...m, status: newStatus, date_status_change: currentDate } : m
            ));
        }
    };
    
    // --- Handler for Material On Hold / Release ---
    const handleMaterialHold = (materialId, newStatus) => {
        const currentDate = new Date().toISOString().split('T')[0];
        const idToUpdate = (typeof materialId === 'object' && materialId !== null) ? materialId.material_id : materialId;

        const actualStatus = newStatus === 'Released' ? 'Retrieved' : 'OnHolded';

        if (isClassNotesOrTasksType) {
            setClassNotesData(prev => prev.map(m => 
                m.material_id === idToUpdate ? { ...m, status: actualStatus, date_status_change: currentDate } : m
            ));
        } else {
            setMaterialsData(prev => prev.map(m => 
                m.material_id === idToUpdate ? { ...m, status: actualStatus, date_status_change: currentDate } : m
            ));
        }
    };

    // --- Handler for Imported Excel Data ---
    const handleImportedData = (importedJson) => {
        if (!selectedMaterialType) {
            alert("Please select a Material Type before importing data.");
            return;
        }

        const currentDate = new Date().toISOString().split('T')[0];

        const formattedData = importedJson.map((row, index) => {
            return {
                "material_id": `IMP_${Date.now() + index}`,
                "material_name": row["Material Name"] || row["material_name"] || `Imported Item ${index + 1}`,
                "size_kb": row["Size (KB)"] || row["size_kb"] || 0,
                "uploded_date": currentDate,
                "uploaded_by": "Super Admin (Import)",
                "subject_code": row["Subject Code"] || row["subject_code"] || 'CA101',
                "status": row["Status"] || row["status"] || "Pending",
                "date_status_change": null,
                "material_type_id": selectedMaterialType.id, 
                "institute_name": "MACP Academy (Import)",
                "institute_id": "INST001",
                "course": row["Course"] || row["course"] || 'N/A',
                "course_id": 'N/A',
                "course_level": row["Level"] || row["course_level"] || 'N/A',
                "course_level_id": 'N/A',
                "package": row["Package"] || row["package"] || 'N/A',
                "batch": row["Batch"] || row["batch"] || 'N/A',
                "class": row["Class"] || row["class"] || 'N/A',
                "start_date": currentDate,
                "end_date": "2026-01-01",
                "is_downloadable": "Yes"
            };
        });

        if (isClassNotesOrTasksType) {
             setClassNotesData(prev => [...prev, ...formattedData]);
        } else {
             setMaterialsData(prev => [...prev, ...formattedData]);
        }
        alert(`Successfully imported ${formattedData.length} items.`);
    };

    
    // --- Handlers for Material CRUD Operations using DynamicForm ---

    const handleAddNewMaterial = () => {
        if (selectedMaterialType) {
            setFormMode('creation');
            // Prefill with selected filters
            const prefill = {
                institute_name: activeFilters.institute_name,
                package: activeFilters.package,
                batch: activeFilters.batch,
                'class': activeFilters['class'],
                subject_code: activeFilters.subject_code,
                // Prefill User Name for both types
                uploaded_by: userName 
            };
            setCurrentFormData(prefill);
            setIsFormOpen(true);
        } else {
            alert("Please select a Material Type before adding a new material.");
        }
    };

    const handleEditMaterial = (material) => {
        setFormMode('edition');
        const mappedData = {
            ...material,
            file_data: material.file_obj || material.material_name,
            drive_link: material.drive_link || '',
            is_downloadable: material.is_downloadable === 'Yes' ? 'Yes' : 'No'
        };
        setCurrentFormData(mappedData);
        setIsFormOpen(true);
    };

    // --- FORM SUBMISSION HANDLER ---
    const handleFormSubmit = (formData, mode) => {
        
        // ** CUSTOM VALIDATION: EITHER FILE OR DRIVE LINK IS MANDATORY **
        // Applies to both MACP and Class Notes/Tasks in this strict mode
        if (isMACPType || isClassNotesOrTasksType) {
            if (!formData.file_data && (!formData.drive_link || formData.drive_link.trim() === '')) {
                alert("Please provide either a File Upload OR a Drive Link. One is mandatory.");
                return; // Stop submission
            }
        }

        const currentDate = new Date().toISOString().split('T')[0];
        
        let sizeKb = 'N/A';
        let fileObj = null;

        if (formData.file_data && formData.file_data instanceof File) {
             sizeKb = Math.round(formData.file_data.size / 1024);
             fileObj = formData.file_data;
        } else if (currentFormData.size_kb) {
            sizeKb = currentFormData.size_kb;
        }

        // Logic for ID: Use entered ID if present, else auto-generate
        const finalMaterialId = (formData.material_id && formData.material_id.trim() !== '') 
            ? formData.material_id 
            : (mode === 'creation' ? `MAT_${Date.now()}` : formData.material_id);

        const materialPayload = {
            ...formData, 
            material_id: finalMaterialId,
            material_type_id: selectedMaterialType.id,
            // Enforce read-only user name on creation
            uploaded_by: (mode === 'creation') ? userName : formData.uploaded_by,
            uploded_date: mode === 'creation' ? currentDate : formData.uploded_date,
            status: mode === 'creation' ? 'Pending' : formData.status,
            date_status_change: mode === 'creation' ? null : currentDate,
            size_kb: sizeKb,
            file_obj: fileObj, 
            
            // Context Data - Prioritize active filters if creating
            institute_name: activeFilters.institute_name || formData.institute_name || 'MACP Academy',
            institute_id: 'INST001',
            course: activeFilters.course ? COURSES_DATA.get(activeFilters.course) : 'Chartered Accountant (CA)', 
            course_id: activeFilters.course || 'CS_ID001', 
            course_level: activeFilters.course_level ? COURSES_LEVELS_DATA.get(activeFilters.course_level) : 'Foundation',
            course_level_id: activeFilters.course_level || 'CSL_ID001', 
            
            package: activeFilters.package || formData.package || Programme_DATA.get('PKG_ID001'), 
            batch: activeFilters.batch || formData.batch || BATCHES_DATA.get('BTCH_ID001'), 
            'class': activeFilters['class'] || formData['class'] || CLASSES_DATA.get('CLS_ID001'),
            subject_code: activeFilters.subject_code || formData.subject_code || 'CA101', 
        };

        const updateState = (prev) => {
            if (mode === 'creation') return [materialPayload, ...prev];
            return prev.map(m => m.material_id === materialPayload.material_id ? materialPayload : m);
        };

        if (isClassNotesOrTasksType) {
             setClassNotesData(updateState);
        } else {
             setMaterialsData(updateState);
        }
    };


    const handleDeleteMaterial = (material) => {
        setDeleteCandidateId(material.material_id);
        setDeleteSource(materialsData.find(m => m.material_id === material.material_id) ? 'macp' : 'class_notes');
        setIsConfirmModalOpen(true);
    };

    const confirmDelete = () => {
        if (deleteSource === 'class_notes') {
            setClassNotesData(prev => prev.filter(m => m.material_id !== deleteCandidateId));
        } else {
            setMaterialsData(prev => prev.filter(m => m.material_id !== deleteCandidateId));
        }
        setDeleteCandidateId(null);
        setDeleteSource(null);
        setIsConfirmModalOpen(false);
    };
    
    const closeConfirmModal = () => {
        setIsConfirmModalOpen(false);
        setDeleteCandidateId(null);
        setDeleteSource(null);
    }
    
    // --- Dynamic Form Configuration ---
    const getFormConfig = () => {

        // --- 1. CONFIG FOR MACP (Materials & Notes) ---
        if (isMACPType) {
            return [
                {
                    name: 'ctx_type',
                    label: 'Material Type',
                    type: 'display-box',
                    displayText: selectedMaterialType?.name || 'None',
                    icon: <FiList/>,
                    fullWidth: false
                },
                {
                    name: 'ctx_course_level',
                    label: 'Course / Level',
                    type: 'display-box',
                    displayText: `${activeFilters.course ? COURSES_DATA.get(activeFilters.course) : 'Course'} / ${activeFilters.course_level ? COURSES_LEVELS_DATA.get(activeFilters.course_level) : 'Level'}`,
                    icon: <FiGrid/>,
                    fullWidth: false
                },
                {
                    name: 'ctx_subject',
                    label: 'Subject',
                    type: 'display-box',
                    displayText: activeFilters.subject_code ? SUBJECTS_DATA.get(activeFilters.subject_code) : 'N/A',
                    icon: <FiBookOpen/>,
                    fullWidth: true
                },
                // ... (rest of MACP fields same as before)
                { name: 'material_id', label: 'Material ID (Optional)', type: 'text-enter', required: false, fullWidth: true, placeholder: 'Auto-generated if left blank' },
                { name: 'material_name', label: 'Material Name', type: 'text-enter', required: true, fullWidth: true, placeholder: 'Enter material name' },
                { name: 'uploaded_by', label: 'Uploaded By', type: 'text-enter', required: true, readOnly: true, fullWidth: true, value: userName },
                { name: 'description', label: 'Description', type: 'text-enter', required: false, fullWidth: true, placeholder: 'Enter description' },
                { name: 'file_data', label: 'Upload File', type: 'file-upload', fullWidth: true, fileUploadLimit: 104857600, hintText: 'Upload a file OR provide a Drive Link below (Mandatory to provide one).' },
                { name: 'drive_link', label: 'Google Drive Link', type: 'text-enter', fullWidth: true, placeholder: 'https://drive.google.com/...' },
                { name: 'is_downloadable', label: 'Allow Download', type: 'single-select', options: [{ label: 'Yes', value: 'Yes' }, { label: 'No', value: 'No' }], required: true, fullWidth: true }
            ];
        }

        // --- 2. CONFIG FOR CLASS NOTES / TASKS (Strict Context Display) ---
        if (isClassNotesOrTasksType) {
            return [
                // Context Row 1: Type + Institute
                {
                    name: 'ctx_type',
                    label: 'Type',
                    type: 'display-box',
                    displayText: selectedMaterialType?.name || 'None',
                    icon: <FiList/>,
                    fullWidth: false
                },
                {
                    name: 'ctx_institute',
                    label: 'Institute',
                    type: 'display-box',
                    displayText: activeFilters.institute_name || 'Institute',
                    icon: <FiGrid/>,
                    fullWidth: false
                },
                
                // Context Row 2: Course / Level + Programme / Batch
                {
                    name: 'ctx_cl',
                    label: 'Course / Level',
                    type: 'display-box',
                    displayText: `${activeFilters.course ? COURSES_DATA.get(activeFilters.course) : 'Course'} / ${activeFilters.course_level ? COURSES_LEVELS_DATA.get(activeFilters.course_level) : 'Level'}`,
                    icon: <FiLayers/>,
                    fullWidth: false
                },
                {
                    name: 'ctx_pb',
                    label: 'Pack / Batch',
                    type: 'display-box',
                    displayText: `${activeFilters.package || 'Pack'} / ${activeFilters.batch || 'Batch'}`,
                    icon: <FiLayers/>,
                    fullWidth: false
                },

                // Context Row 3: Class + Subject
                {
                    name: 'ctx_cls',
                    label: 'Class',
                    type: 'display-box',
                    displayText: activeFilters['class'] || 'Class',
                    icon: <FiGrid/>,
                    fullWidth: false
                },
                {
                    name: 'ctx_sub',
                    label: 'Subject',
                    type: 'display-box',
                    displayText: activeFilters.subject_code ? SUBJECTS_DATA.get(activeFilters.subject_code) : 'Subject',
                    icon: <FiBookOpen/>,
                    fullWidth: false
                },

                // Input Fields
                {
                    name: 'material_id',
                    label: 'Material ID (Optional)',
                    type: 'text-enter',
                    required: false,
                    fullWidth: true,
                    placeholder: 'Auto-generated if left blank'
                },
                {
                    name: 'material_name',
                    label: 'Material Name',
                    type: 'text-enter',
                    required: true,
                    fullWidth: true,
                    placeholder: 'Enter material name'
                },
                {
                    name: 'uploaded_by',
                    label: 'Uploaded By',
                    type: 'text-enter',
                    required: true,
                    readOnly: true,
                    fullWidth: true,
                    value: userName
                },
                {
                    name: 'description',
                    label: 'Description',
                    type: 'text-enter',
                    required: false,
                    fullWidth: true,
                    placeholder: 'Brief summary...'
                },
                {
                    name: 'file_data',
                    label: 'Upload File',
                    type: 'file-upload',
                    fullWidth: true,
                    fileUploadLimit: 104857600, // 100MB
                    hintText: 'Upload a file OR provide a Drive Link below (Mandatory to provide one).'
                },
                {
                    name: 'drive_link',
                    label: 'Google Drive Link',
                    type: 'text-enter',
                    fullWidth: true,
                    placeholder: 'https://drive.google.com/...'
                },
                {
                    name: 'is_downloadable',
                    label: 'Allow Download',
                    type: 'single-select',
                    options: [
                        { label: 'Yes', value: 'Yes' },
                        { label: 'No', value: 'No' }
                    ],
                    required: true,
                    fullWidth: true
                }
            ];
        }

        return []; // Fallback
    };
    
    // --- PDF DOWNLOAD HANDLER ---
    const handleDownloadSamplePdf = (row) => {
        const doc = new jsPDF();
        
        doc.setFontSize(18);
        doc.text("MACP Academy - Sample Material", 20, 20);
        
        doc.setFontSize(12);
        doc.text(`Material ID: ${row.material_id || 'N/A'}`, 20, 40);
        doc.text(`Material Name: ${row.material_name || 'N/A'}`, 20, 50);
        doc.text(`Uploaded By: ${row.uploaded_by || 'N/A'}`, 20, 60);
        doc.text(`Date: ${row.uploded_date || 'N/A'}`, 20, 70);
        
        doc.text("This is a sample PDF generated for testing purposes.", 20, 90);
        
        doc.save(`${row.material_name || 'sample'}_sample.pdf`);
    };

    const classNotesColumnOrder = [
        'material_id', 'material_name', 'course', 'course_level',
        'package', 'batch', 'class', 'subject_code', 
        'size_kb', 'uploaded_by', 'uploded_date', 'status', 'date_status_change',
        'view' // Added View Column
    ];
    
    // UPDATED: EXCLUDED status and date_status_change for MCP views
    const macpColumnOrder = [
        'material_id', 'material_name', 
        'course', 'course_level',
        'subject_code', 'size_kb', 
        'uploaded_by', 'uploded_date', 
        'view' // Added View Column
        // 'status', // REMOVED
        // 'date_status_change' // REMOVED
    ];

    return (
        <div className="mm_wrapper">
            <div className="mm_header">
                <h1 className="mm_page-title">Materials Management</h1>
                <div className="mm_selection-path">
                    {selectedMaterialType && (
                        <span><FiList/> <strong>{selectedMaterialType.name}</strong></span>
                    )}
                </div>
            </div>
            
            {/* 1. Materials Type Selection */}
            <CardSlider
                institutes={MATERIALS_TYPE_DATA}
                title='Materials Type'
                icon_title="Materials"
                selectedCard={selectedMaterialType}
                onSelectInstitute={handleMaterialTypeSelect}
            />

            {/* 2. Material List (Dynamic Table) - Class Notes/Tasks */}
            {/* NOTES:
                - userRole={'super admin'} ensures Approval buttons show if onStatusChange is passed.
                - onEdit/onDelete are REMOVED for this view.
                - onStatusChange and onHold are ADDED.
            */}
            {showClassNotesTableSection && (
                <div ref={materialListRef} className="mm_material-list-section">
                  <DynamicTable
                        data={finalClassNotesData} 
                        unfilteredData={classNotesData} 
                        
                        columnOrder={classNotesColumnOrder} 
                        
                        // ACTION HANDLERS (Approval/Reject/Hold)
                        onStatusChange={ (userRole === 'Super Admin' || userRole === 'Admin') ? handleMaterialStatusChange : null} 
                        onHold={(userRole === 'Super Admin' || userRole === 'Admin') ?handleMaterialHold : null}
                        
                        // VIEW HANDLER
                        onView={handleDownloadSamplePdf}
                        
                        title={selectedMaterialType.name}
                        customDescription="** You have to choose ALL filters appropriately for uploading materials **"
                        onSearch={handleSearchChange}
                        filterDefinitions={classNotesFilterDefinitions} 
                        activeFilters={activeFilters}
                        onFilterChange={handleFilterChange}
                        pillColumns={['status']}
                        
                        // ADD NEW Condition (Teacher Only, All Filters)
                        onAddNew={shouldShowClassNotesAdd ? handleAddNewMaterial : undefined} 
                        userRole={userRole}
                        
                        // EDIT/DELETE REMOVED
                    />
                </div>
            )}
            
            {/* 3. Material List (Dynamic Table) - MACP Materials */}
            {/* NOTES:
                - This section has Edit/Delete enabled.
                - Approval buttons (onStatusChange) are REMOVED.
                - Status columns are HIDDEN via macpColumnOrder.
            */}
            {showMACPTableSection && (
                <div ref={materialListRef} className="mm_material-list-section">
                    <DynamicTable
                        data={finalMACPData} 
                        unfilteredData={materialsData} 
                        
                        columnOrder={macpColumnOrder} 
                        
                        // CRUD ACTIONS (Edit/Delete)
                        onEdit={ (userRole === 'Super Admin' || userRole === 'Admin') ? handleEditMaterial : null} 
                        onDelete={ (userRole === 'Super Admin' || userRole === 'Admin') ?handleDeleteMaterial : null}
                        
                        // VIEW HANDLER
                        onView={handleDownloadSamplePdf}

                        userRole={userRole} 
                        // ADD NEW Condition (Admin/Super Admin Only, Specific Filters)
                        onAddNew={shouldShowMACPAdd ? handleAddNewMaterial : undefined} 
                        
                        title={selectedMaterialType.name}
                        customDescription="** For uploading material for MCP you have to choose Course, Level and Subject appropriately **"
                        onSearch={handleSearchChange}
                        filterDefinitions={macpFilterDefinitions} 
                        activeFilters={activeFilters}
                        onFilterChange={handleFilterChange}
                        pillColumns={['status']}
                    />
                </div>
            )}

            <ConfirmationModal 
                isOpen={isConfirmModalOpen}
                title={`Confirm Delete`}
                message={`Are you sure you want to permanently delete this item?`}
                onConfirm={confirmDelete}
                onCancel={closeConfirmModal}
            />

            <DynamicForm
                isOpen={isFormOpen}
                mode={formMode}
                fieldsConfig={getFormConfig()}
                initialData={currentFormData}
                onClose={() => setIsFormOpen(false)}
                onSubmit={handleFormSubmit}
            />
        </div>
    ); 
};

export default MaterialManagement;