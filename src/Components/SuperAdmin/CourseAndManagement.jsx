import CardSlider from '../../Components/Reusable/CardSlider';
import React, { useState, useEffect, useRef, useMemo } from "react";
import { FiAlertTriangle } from "react-icons/fi";
import { FaEdit, FaFileUpload } from "react-icons/fa"; 
import "../../Styles/SuperAdmin/CourseAndManagement.css";
import DynamicTable from '../../Components/Reusable/DynamicTable';
import DynamicForm from '../../Components/Reusable/DynamicForm'; 

// Static list of available teachers
const AVAILABLE_TEACHERS = [
    'Mr. Ramesh Krishnan', 
    'Ms. Deepa Srinivasan', 
    'Mr. S. Gopinath', 
    'Ms. Kavitha Raj', 
    'Mr. Aravind Kumar',
    'Ms. Priya Shankar',
];

// Helper to generate a date offset
const getDate = (offset) => {
    const d = new Date();
    d.setDate(d.getDate() - offset);
    return d.toISOString().split('T')[0];
};

// =================================================================
// === DATA STRUCTURE ===
// =================================================================
const SUBJECTS_WITH_CHAPTERS_DATA = [
    { 
        code: 'CA101', name: 'Financial Accounting', chapters: 10, periods: 65, teacher: 'Mr. Ramesh Krishnan', 
        chapters_data: [
            { 
                id: 'C01', chapter_name: 'Introduction to Accounting', created_by: 'Admin 1', 
                created_on: getDate(10), total_hours: 15, 
              topics: [
                  { id: 'T01', topic_name: 'GAAP Basics', created_by: 'Tutor A', created_on: getDate(10), total_hours: 3 },
                  { id: 'T02', topic_name: 'Accounting Equation', created_by: 'Tutor A', created_on: getDate(10), total_hours: 4 },
              ] 
            },
        ]
    },
    { 
        code: 'CA102', name: 'Cost Accounting', chapters: 8, periods: 60, teacher: 'Ms. Deepa Srinivasan', 
        chapters_data: [
            { 
                id: 'C03', chapter_name: 'Material Costing', created_by: 'Admin 1', 
                created_on: getDate(7), total_hours: 20, 
              topics: [
                  { id: 'T11', topic_name: 'FIFO & LIFO', created_by: 'Tutor A', created_on: getDate(7), total_hours: 5 },
              ] 
            }
        ]
    },
];

// --- Main Component ---
const CourseManagement = ({ userRole }) => {
    // Column orders
    const subjectColumnOrder = ['code', 'name', 'chapters', 'periods', 'teacher'];
    const chapterColumnOrder = ['sno', 'chapter_name', 'created_by', 'created_on', 'total_hours'];
    const topicColumnOrder = ['sno', 'topic_name', 'created_by', 'created_on', 'total_hours'];

    // Refs
    const levelsRef = useRef(null);
    const subjectsTableRef = useRef(null);
    const chapterDetailsRef = useRef(null);

    // --- STATE MANAGEMENT ---
    
    // 1. Initialize State with your default Maps
    const [coursesData, setCoursesData] = useState(new Map([
        ['CS_ID001', 'Chartered Accountant (CA)'],
        ['CS_ID002', 'Cost Management Accountant (CMA)'],
        ['CS_ID003', 'Associate Cost and Management Accountant (ACMA)']
    ]));

    const [levelsData, setLevelsData] = useState(new Map([
        ['CSL_ID001', 'Foundation'],
        ['CSL_ID002', 'Intermediate'],
        ['CSL_ID003', 'Final']
    ]));

    const [activeCourseId, setActiveCourseId] = useState(null);
    const [activeLevelId, setActiveLevelId] = useState(null);
    const [subjectsData, setSubjectsData] = useState(SUBJECTS_WITH_CHAPTERS_DATA);
    
    // Selection State
    const [selectedSubject, setSelectedSubject] = useState(null);
    const [selectedChapter, setSelectedChapter] = useState(null);
    const [selectedRowId, setSelectedRowId] = useState(null); 

    const [confirmDelete, setConfirmDelete] = useState(null);
    const [tableSearchTerm, setTableSearchTerm] = useState(""); 
    
    // --- Dynamic Form State ---
    const [formState, setFormState] = useState({
        isOpen: false,
        type: null, // 'course', 'level', 'subject'
        initialData: {}
    });

    // --- FORM CONFIGURATION GENERATOR ---
    const getFormConfig = (type) => {
        if (type === 'course') {
            return [
                { 
                    name: 'name', 
                    label: 'Course Name', 
                    type: 'text-enter', 
                    required: true, 
                    placeholder: 'e.g., Chartered Accountant' 
                },
                {
                    name: 'id',
                    label: 'Course ID (Optional)',
                    type: 'text-enter',
                    required: false,
                    placeholder: 'Enter ID or leave blank to auto-generate'
                },
                { 
                    name: 'description', 
                    label: 'Description', 
                    type: 'text-enter', 
                    fullWidth: true,
                    placeholder: 'Add a brief description (Optional)'
                }
            ];
        } 
        else if (type === 'level') {
            const selectedCourseName = activeCourseId ? coursesData.get(activeCourseId) : '';
            return [
                { 
                    name: 'courseName', 
                    label: 'Selected Course', 
                    type: 'text-enter', 
                    readOnly: true, 
                    required: true,
                    className: 'cm_field-readonly' 
                },
                { 
                    name: 'name', 
                    label: 'Level Name', 
                    type: 'text-enter', 
                    required: true, 
                    placeholder: 'e.g., Foundation' 
                },
                {
                    name: 'id',
                    label: 'Level ID (Optional)',
                    type: 'text-enter',
                    required: false,
                    placeholder: 'Enter ID or leave blank to auto-generate'
                },
                { 
                    name: 'description', 
                    label: 'Description', 
                    type: 'text-enter', 
                    fullWidth: true,
                    placeholder: 'Add a brief description (Optional)'
                }
            ];
        } 
        else if (type === 'subject') {
            const teacherOptions = AVAILABLE_TEACHERS.map(t => ({ label: t, value: t }));
            
            return [
                // 1. Basic Subject Details
                { 
                    name: 'name', 
                    label: 'Subject Name', 
                    type: 'text-enter', 
                    required: true,
                    placeholder: 'e.g., Advanced Auditing'
                },
                { 
                    name: 'code', 
                    label: 'Subject Code', 
                    type: 'text-enter', 
                    required: true,
                    placeholder: 'e.g., ADT501'
                },
                { 
                    name: 'periods', 
                    label: 'Estimated Periods', 
                    type: 'number-limit', 
                    numberLimit: 300,
                    required: true 
                },
                { 
                    name: 'teacher', 
                    label: 'Default Teacher', 
                    type: 'single-select', 
                    options: teacherOptions,
                    required: true,
                    fullWidth: true
                },

                // 2. REPEATER FIELD FOR CHAPTERS
                {
                    name: 'manual_header',
                    type: 'display-box',
                    displayText: 'Create Chapters',
                    icon: <FaEdit />,
                    fullWidth: true
                },
                {
                    name: 'manualChapters', // Array of chapters
                    label: 'Add Chapters',
                    type: 'repeater-group',
                    fullWidth: true,
                    subFields: [
                        { name: 'no', label: 'No.', placeholder: '01', width: '20%' },
                        { name: 'title', label: 'Chapter Name', placeholder: 'Introduction...', width: '70%' }
                    ]
                },

                // 3. Separator for File Upload
                // {
                //     name: 'upload_header',
                //     type: 'display-box',
                //     displayText: 'Option B: Upload Syllabus File',
                //     icon: <FaFileUpload />,
                //     fullWidth: true
                // },
                // { 
                //     name: 'syllabusFile', 
                //     label: 'Chapter Syllabus (PDF/Excel)', 
                //     type: 'file-upload', 
                //     fileUploadLimit: 5242880, 
                //     required: false, 
                //     fullWidth: true,
                //     hintText: "Upload a file to auto-extract chapters."
                // },
            ];
        }
        return [];
    };

    // Filtered Subjects Data
    const filteredSubjects = useMemo(() => {
        if (!activeLevelId) return [];
        if (!tableSearchTerm) return subjectsData; 
        const lowerCaseSearch = tableSearchTerm.toLowerCase();
        return subjectsData.filter(subject => 
            subject.name.toLowerCase().includes(lowerCaseSearch) ||
            subject.code.toLowerCase().includes(lowerCaseSearch) ||
            subject.teacher.toLowerCase().includes(lowerCaseSearch)
        );
    }, [activeLevelId, tableSearchTerm, subjectsData]);

    // =================================================================
    // === HANDLERS ===
    // =================================================================
    
    const handleDataImported = (importedJson) => {
        if (!activeLevelId) {
            alert("Please select a Course and Level before importing subjects.");
            return;
        }
        const newSubjects = importedJson.map((row, index) => ({
            code: row.code || `IMP${Date.now() + index}`,
            name: row.name || "Imported Subject",
            chapters: parseInt(row.chapters, 10) || 0,
            periods: parseInt(row.periods, 10) || 0,
            teacher: row.teacher || AVAILABLE_TEACHERS[0],
            chapters_data: []
        }));
        setSubjectsData(prev => [...newSubjects, ...prev]);
        alert(`Successfully imported ${newSubjects.length} subjects.`);
    };

    const handleSubjectRowClick = (subjectCode) => {
        const subject = subjectsData.find(s => s.code === subjectCode);
        if (selectedSubject?.code === subjectCode) {
            setSelectedSubject(null);
            setSelectedChapter(null); 
            setSelectedRowId(null);
        } else {
            setSelectedSubject(subject);
            setSelectedChapter(null); 
            setSelectedRowId(subjectCode);
        }
    };
    
    const handleChapterRowClick = (chapterId) => {
        const chapter = selectedSubject.chapters_data.find(c => c.id === chapterId);
        if (selectedChapter?.id === chapterId) {
            setSelectedChapter(null);
            setSelectedRowId(selectedSubject.code); 
        } else {
            setSelectedChapter(chapter);
            setSelectedRowId(chapterId);
        }
    }

    const handleCourseSelect = (courseId) => {
        setActiveCourseId(courseId);
        setActiveLevelId(null);
        setSelectedSubject(null); 
        setSelectedChapter(null);
        setSelectedRowId(null);
    };

    const handleLevelSelect = (levelId) => {
        setActiveLevelId(levelId);
        setSelectedSubject(null); 
        setSelectedChapter(null);
        setSelectedRowId(null);
        setTableSearchTerm(''); 
    };
    
    // --- OPEN DYNAMIC FORM HANDLERS ---

    const handleAddCourseClick = () => {
        setFormState({
            isOpen: true,
            type: 'course',
            initialData: { name: '', id: '', description: '' }
        });
    };

    const handleAddLevelClick = () => {
        if (!activeCourseId) {
            alert("Please select a Course first.");
            return;
        }
        const selectedCourseName = coursesData.get(activeCourseId) || "Unknown Course";
        setFormState({
            isOpen: true,
            type: 'level',
            initialData: { 
                courseName: selectedCourseName, 
                name: '', 
                id: '', 
                description: '' 
            }
        });
    };

    const handleAddSubjectClick = () => {
        setFormState({
            isOpen: true,
            type: 'subject',
            initialData: { 
                name: '', 
                code: '', 
                periods: 50, 
                teacher: AVAILABLE_TEACHERS[0],
                syllabusFile: null,
                manualChapters: [] // Initialize array
            }
        });
    };

    // --- SUBMIT DYNAMIC FORM HANDLER ---
    const handleDynamicFormSubmit = (formData) => {
        const type = formState.type;

        if (type === 'course') {
            const newId = (formData.id && formData.id.trim() !== "") 
                ? formData.id 
                : `CS_ID${Date.now()}`;
            
            setCoursesData(prev => {
                const newMap = new Map(prev);
                newMap.set(newId, formData.name);
                return newMap;
            });
        } 
        else if (type === 'level') {
            const newId = (formData.id && formData.id.trim() !== "")
                ? formData.id
                : `CSL_ID${Date.now()}`;

            setLevelsData(prev => {
                const newMap = new Map(prev);
                newMap.set(newId, formData.name);
                return newMap;
            });
        } 
        else if (type === 'subject') {
            const initialChapters = [];

            // 1. ITERATE OVER REPEATER ARRAY
            if (formData.manualChapters && formData.manualChapters.length > 0) {
                formData.manualChapters.forEach((ch, idx) => {
                    initialChapters.push({
                        id: `C_MANUAL_${Date.now()}_${idx}`,
                        chapter_name: ch.title || 'Untitled Chapter',
                        chapter_no: ch.no || (idx + 1).toString(),
                        created_by: 'Manual Entry',
                        created_on: getDate(0),
                        total_hours: 0,
                        topics: []
                    });
                });
            }

            // 2. Logic for file upload
            let chapterCountDisplay = 0;
            if (formData.syllabusFile) {
                chapterCountDisplay = "Syllabus Uploaded";
            } else {
                chapterCountDisplay = initialChapters.length;
            }

            const newSubject = {
                code: formData.code,
                name: formData.name,
                periods: formData.periods,
                teacher: formData.teacher,
                chapters: chapterCountDisplay,
                chapters_data: initialChapters 
            };
            
            setSubjectsData(prev => [newSubject, ...prev]);
        }
        
        setFormState({ isOpen: false, type: null, initialData: {} });
    };

    const handleDeleteMaterial = (item) => {
        setConfirmDelete({ type: 'subject', id: item.code });
    };
    
    const handleConfirmDelete = () => {
        if (!confirmDelete) return;
        if(confirmDelete.type === 'subject') {
             setSubjectsData(prev => prev.filter(s => s.code !== confirmDelete.id));
             setSelectedSubject(null);
        }
        setConfirmDelete(null);
    };

    const handleTableSearch = (query) => {
        setTableSearchTerm(query);
    };
    
    // --- Scroll Effects ---
    const scrollToRef = (ref) => {
        if (ref.current) ref.current.scrollIntoView({ behavior: 'smooth', block: 'center' });
    };

    useEffect(() => { window.scrollTo(0, 0); }, []);
    useEffect(() => { if (activeCourseId) scrollToRef(levelsRef); }, [activeCourseId]);
    useEffect(() => { if (activeLevelId) setTimeout(() => scrollToRef(subjectsTableRef), 100); }, [activeLevelId]);
    useEffect(() => { if (selectedSubject) setTimeout(() => scrollToRef(chapterDetailsRef), 100); }, [selectedSubject]);


    // =================================================================
    // RENDER FUNCTIONS
    // =================================================================

    const renderCourseSelection = () => (
        <div className="cm_step-card cm_step-1">
            <CardSlider
                institutes={coursesData}
                title='Courses'
                icon_title="Courses"
                fromTabOf="Courses"
                onSelectInstitute={handleCourseSelect}
                onAddButtonClick={handleAddCourseClick} 
            />
        </div>
    );

    const renderLevelSelection = () => activeCourseId && (
        <div ref={levelsRef} className="cm_step-card cm_step-2">
            <CardSlider
                institutes={levelsData}
                title={ 'Levels'}
                icon_title="Levels"
                fromTabOf="Levels"
                onSelectInstitute={handleLevelSelect}
                onAddButtonClick={handleAddLevelClick}
            />
        </div>
    );

    const renderMaterialsTable = () => activeLevelId && (
            <div ref={subjectsTableRef} className="cm_step-card cm_step-3">
                <DynamicTable
                    data={filteredSubjects} 
                    unfilteredData={subjectsData}
                    columnOrder={subjectColumnOrder} 
                    onEdit={(item) => alert(`Edit ${item.name}`)}
                    onDelete={handleDeleteMaterial}
                    title={`Subjects`}
                    onSearch={handleTableSearch}
                    onAddNew={handleAddSubjectClick}
                    customDescription="** Select rows to view Chapters approve **"
                    userRole={userRole}
                    onRowClickable={true}
                    onRowClick={handleSubjectRowClick} 
                    selectedRowId={selectedSubject ? selectedSubject.code : null}
                />
            </div>
    );
    
    const renderChapterDetails = () => selectedSubject && (
        <div ref={chapterDetailsRef} className="cm_step-card cm_chapter-separate-section">
            <DynamicTable
                data={selectedSubject.chapters_data}
                columnOrder={chapterColumnOrder}
                title="Chapters"
                customDescription="** Select rows to view Topics **"
                onRowClickable={true}
                onRowClick={handleChapterRowClick}
                selectedRowId={selectedChapter ? selectedChapter.id : null}
            />
            {selectedChapter && (
                <div className="cm_chapter-details-topics">
                    <DynamicTable
                        data={selectedChapter.topics}
                        columnOrder={topicColumnOrder}
                        title="Topics"
                    />
                </div>
            )}
        </div>
    );

    return (
        <div className="cm_wrapper">
            <h1 className="cm_title">Course and Material Management</h1>

            {renderCourseSelection()}
            {renderLevelSelection()}
            {renderMaterialsTable()}
            {renderChapterDetails()}

            {formState.isOpen && (
                <DynamicForm 
                    isOpen={formState.isOpen}
                    mode={'creation'}
                    fieldsConfig={getFormConfig(formState.type)}
                    initialData={formState.initialData}
                    onClose={() => setFormState({ isOpen: false, type: null, initialData: {} })}
                    onSubmit={handleDynamicFormSubmit}
                />
            )}

            {confirmDelete && (
                <div className={`cm_model-overlay ${confirmDelete ? 'active' : ''}`}>
                    <div className="cm_model-content cm_confirm-popup">
                        <FiAlertTriangle size={32} className="cm_confirm-icon" />
                        <h4>Confirm Deletion</h4>
                        <p>Are you sure you want to **delete** this item? This action is irreversible.</p>
                        <div className="cm_modal-actions">
                            <button className="cm_btn-secondary" onClick={() => setConfirmDelete(null)}>Cancel</button>
                            <button className="cm_btn-delete" onClick={handleConfirmDelete}>Confirm Delete</button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default CourseManagement;