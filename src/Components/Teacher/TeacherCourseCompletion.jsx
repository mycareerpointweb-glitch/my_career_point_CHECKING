import React, { useState, useMemo, useEffect } from 'react';
import DynamicTable from '../Reusable/DynamicTable';
import DynamicForm from '../Reusable/DynamicForm'; 
import { 
  Plus,
  X,
  Save,
  Trash2,
  Edit2
} from 'lucide-react';

// ==========================================
// 1. MOCK DATA
// ==========================================
const RAW_HIERARCHY_DATA = {
    institutions_reference: [{ institution_id: "inst_01", name: "Green Valley Institute" }],
    courses_reference: [{ course_id: "course_sci", course_name: "Science Stream" }],
    batches_reference: [{ batch_id: "batch_2024_A", batch_name: "Batch 2024-A (Morning)" }],
    teachers_reference: [
        { teacher_id: "T_SARAH", name: "Prof. Sarah Wilson", subjects_taught_ids: ["sub_id_1"] }
    ],
    subjects_reference: [
        { subject_id: "sub_id_1", subject_name: "CA/CMA Accounts" }
    ],
    data: [
        {
            institution_id: "inst_01",
            courses: [
                {
                    course_id: "course_sci",
                    levels: [
                        {
                            level_id: "lvl_12",
                            level_name: "Grade 12",
                            batches: [
                                {
                                    batch_id: "batch_2024_A",
                                    package_name: "Premium Pack", 
                                    classes: [
                                        {
                                            class_id: "class_12A",
                                            class_name: "Class 12-A",
                                            common_subjects_ids: ["sub_id_1"]
                                        }
                                    ]
                                }
                            ]
                        }
                    ]
                }
            ]
        }
    ]
};

const INITIAL_CHAPTERS = {
    "sub_id_1": [
        { 
            uniqueId: "chp_1", chapterNo: 1, chapterName: "Basic Accounting Principles", description: "Intro to accounting",
            actualHours: 20, takenHours: 0, status: "Pending", 
            startDate: "", endDate: "" 
        },
        { 
            uniqueId: "chp_2", chapterNo: 2, chapterName: "Depreciation Methods", description: "SLM and WDV methods",
            actualHours: 15, takenHours: 15, status: "Accepted", 
            startDate: "2023-11-01", 
            endDate: "2023-11-05"
        },
    ]
};

const CHAPTER_STATUS_COLORS = {
    'Accepted': 'success',
    'Approved': 'success',
    'Completed': 'success',
    'Ongoing': 'primary',
    'Pending': 'warning',
    'Rejected': 'danger',
    'Not Started': 'default'
};

// ==========================================
// 2. MAIN COMPONENT
// ==========================================
const TeacherCompletionPage = ({ userRole }) => {
    const CURRENT_TEACHER_ID = "T_SARAH";
    
    // State Management
    const [activeFilters, setActiveFilters] = useState({});
    const [activeChapterFilters, setActiveChapterFilters] = useState({});
    const [subjectSearch, setSubjectSearch] = useState('');
    const [chapterSearch, setChapterSearch] = useState('');
    const [selectedSubjectId, setSelectedSubjectId] = useState(null);
    const [selectedChapterId, setSelectedChapterId] = useState(null);
    const [chapterData, setChapterData] = useState(INITIAL_CHAPTERS);

    // DynamicForm States
    const [isFormOpen, setIsFormOpen] = useState(false);
    const [formMode, setFormMode] = useState('creation'); // 'creation' or 'edition'
    const [editingChapter, setEditingChapter] = useState({});

    // 1. CALCULATE SUBJECT LIST (Data Source)
    const subjectList = useMemo(() => {
        const rows = [];
        const raw = RAW_HIERARCHY_DATA;
        const instMap = raw.institutions_reference.reduce((acc, i) => ({...acc, [i.institution_id]: i.name}), {});
        const courseMap = raw.courses_reference.reduce((acc, c) => ({...acc, [c.course_id]: c.course_name}), {});
        const batchMap = raw.batches_reference.reduce((acc, b) => ({...acc, [b.batch_id]: b.batch_name}), {});
        const subjectMap = raw.subjects_reference.reduce((acc, s) => ({...acc, [s.subject_id]: s.subject_name}), {});
        const teacher = raw.teachers_reference.find(t => t.teacher_id === CURRENT_TEACHER_ID);
        const mySubjects = teacher ? teacher.subjects_taught_ids : [];

        raw.data.forEach(inst => {
            inst.courses.forEach(course => {
                course.levels.forEach(level => {
                    level.batches.forEach(batch => {
                        batch.classes.forEach(cls => {
                            const classSubjects = cls.common_subjects_ids.filter(sid => mySubjects.includes(sid));
                            classSubjects.forEach(subId => {
                                const chapters = chapterData[subId] || [];
                                const totalActual = chapters.reduce((sum, ch) => sum + ch.actualHours, 0);
                                const totalTaken = chapters.reduce((sum, ch) => sum + ch.takenHours, 0);
                                const percent = totalActual > 0 ? Math.round((totalTaken / totalActual) * 100) : 0;
                                rows.push({
                                    id: subId, 
                                    institution: instMap[inst.institution_id],
                                    course: courseMap[course.course_id],
                                    level: level.level_name,
                                    programme: batch.package_name || "Default Package",
                                    batch: batchMap[batch.batch_id],
                                    class_name: cls.class_name,
                                    subject: subjectMap[subId],
                                    total_actual_hours: `${totalActual} Hrs`,
                                    total_taken_hours: `${totalTaken} Hrs`,
                                    percent_completed: (
                                        <div className="flex items-center gap-2">
                                            <span className="text-xs font-bold w-8 text-right">{percent}%</span>
                                            <div className="w-16 bg-gray-200 rounded-full h-1.5">
                                                <div className="bg-blue-600 h-1.5 rounded-full" style={{width: `${percent}%`}}></div>
                                            </div>
                                        </div>
                                    )
                                });
                            });
                        });
                    });
                });
            });
        });

        if (subjectSearch) {
            const lowerQuery = subjectSearch.toLowerCase();
            return rows.filter(r => r.subject.toLowerCase().includes(lowerQuery) || r.class_name.toLowerCase().includes(lowerQuery));
        }
        return rows;
    }, [chapterData, subjectSearch]);


    // 2. GENERATE OPTIONS FOR DROPDOWNS
    const formOptions = useMemo(() => {
        const getUniqueOptions = (key) => {
            const uniqueValues = [...new Set(subjectList.map(item => item[key]))];
            return uniqueValues.map(val => ({ label: val, value: val }));
        };

        return {
            institution: getUniqueOptions('institution'),
            course: getUniqueOptions('course'),
            level: getUniqueOptions('level'),
            programme: getUniqueOptions('programme'),
            batch: getUniqueOptions('batch'),
            class_name: getUniqueOptions('class_name'),
            subject: getUniqueOptions('subject'),
            // Mock Chapter Numbers 1-50
            chapterNos: Array.from({ length: 50 }, (_, i) => ({ label: `${i + 1}`, value: i + 1 }))
        };
    }, [subjectList]);


    // 3. CONFIGURATION FOR DYNAMIC FORM
    const chapterFieldsConfig = [
        // --- Context Fields (Dropdowns) ---
        { 
            name: 'institution', 
            label: 'Institution', 
            type: 'single-select', 
            options: formOptions.institution, 
            required: true, 
            fullWidth: false 
        },
        { 
            name: 'course', 
            label: 'Course', 
            type: 'single-select', 
            options: formOptions.course, 
            required: true, 
            fullWidth: false 
        },
        { 
            name: 'level', 
            label: 'Level', 
            type: 'single-select', 
            options: formOptions.level, 
            required: true, 
            fullWidth: false 
        },
        { 
            name: 'programme', 
            label: 'Programme', 
            type: 'single-select', 
            options: formOptions.programme, 
            required: true, 
            fullWidth: false 
        },
        { 
            name: 'batch', 
            label: 'Batch', 
            type: 'single-select', 
            options: formOptions.batch, 
            required: true, 
            fullWidth: false 
        },
        { 
            name: 'class_name', 
            label: 'Class', 
            type: 'single-select', 
            options: formOptions.class_name, 
            required: true, 
            fullWidth: false 
        },
        { 
            name: 'subject', 
            label: 'Subject', 
            type: 'single-select', 
            options: formOptions.subject, 
            required: true, 
            fullWidth: false 
        },

        // --- User Input Fields ---
        {
            name: 'chapterNo',
            label: 'Chapter No',
            type: 'single-select', // Changed to dropdown
            options: formOptions.chapterNos,
            required: true,
            fullWidth: false
        },
        {
            name: 'chapterName',
            label: 'Chapter Name',
            type: 'text-enter',
            required: false, 
            fullWidth: false
        },
        {
            name: 'description',
            label: 'Description',
            type: 'text-enter',
            required: false,
            fullWidth: true 
        },
        {
            name: 'startDate',
            label: 'Start Date',
            type: 'date-start', 
            required: true, 
            fullWidth: false
        },
        {
            name: 'endDate',
            label: 'End Date',
            type: 'date-end', 
            required: true, 
            fullWidth: false
        }
    ];

    // Helper to get current Subject Details for the Form
    const getSelectedSubjectDetails = () => {
        if (!selectedSubjectId) return {};
        const subjectRow = subjectList.find(s => s.id === selectedSubjectId);
        if (!subjectRow) return {};
        
        return {
            institution: subjectRow.institution,
            course: subjectRow.course,
            level: subjectRow.level,
            programme: subjectRow.programme,
            batch: subjectRow.batch,
            class_name: subjectRow.class_name,
            subject: subjectRow.subject
        };
    };

    const handleSaveChapter = (formData) => {
        if (!selectedSubjectId) return;

        if (formMode === 'edition') {
            setChapterData(prev => ({
                ...prev,
                [selectedSubjectId]: prev[selectedSubjectId].map(ch => 
                    ch.uniqueId === editingChapter.uniqueId 
                    ? { 
                        ...ch, 
                        chapterNo: parseInt(formData.chapterNo), 
                        chapterName: formData.chapterName, 
                        description: formData.description,
                        startDate: formData.startDate,
                        endDate: formData.endDate
                      } 
                    : ch
                )
            }));
        } else {
            const newChapter = {
                uniqueId: `chp_${Date.now()}`,
                chapterNo: parseInt(formData.chapterNo),
                chapterName: formData.chapterName,
                description: formData.description,
                actualHours: 10, 
                takenHours: 0,
                status: "Pending", 
                startDate: formData.startDate,
                endDate: formData.endDate
            };
            setChapterData(prev => ({
                ...prev,
                [selectedSubjectId]: [...(prev[selectedSubjectId] || []), newChapter]
            }));
        }
    };

    const handleEditChapterAction = (row) => {
        const chapter = chapterData[selectedSubjectId].find(c => c.uniqueId === row.uniqueId);
        const subjectContext = getSelectedSubjectDetails();

        if (chapter) {
            setEditingChapter({
                ...subjectContext,
                ...chapter
            });
            setFormMode('edition');
            setIsFormOpen(true);
        }
    };

    const handleAddNewClick = () => {
        const subjectContext = getSelectedSubjectDetails();
        setEditingChapter({
            ...subjectContext,
            chapterNo: '',
            chapterName: '',
            description: '',
            startDate: '',
            endDate: ''
        });
        setFormMode('creation');
        setIsFormOpen(true);
    };

    const handleDeleteChapterAction = (row) => {
        if(window.confirm(`Are you sure you want to delete chapter "${row.chapterName}"?`)) {
            setChapterData(prev => ({
                ...prev,
                [selectedSubjectId]: prev[selectedSubjectId].filter(c => c.uniqueId !== row.uniqueId)
            }));
        }
    };

    const chapterList = useMemo(() => {
        if (!selectedSubjectId) return [];
        let chapters = chapterData[selectedSubjectId] || [];

        if (activeChapterFilters.status) {
            chapters = chapters.filter(c => c.status === activeChapterFilters.status);
        }
        if (activeChapterFilters.chapterNo) {
            const targetNo = parseInt(activeChapterFilters.chapterNo.replace('Ch-', ''));
            chapters = chapters.filter(c => c.chapterNo === targetNo);
        }

        let formattedChapters = chapters.map(chap => {
            return {
                uniqueId: chap.uniqueId,
                chapterNo: `Ch-${chap.chapterNo}`,
                chapterName: chap.chapterName,
                actualHours: `${chap.actualHours} hrs`,
                status: chap.status,
                dateSchedule: (chap.startDate && chap.endDate) ? (
                    <span>{chap.startDate} to {chap.endDate}</span>
                ) : <span>--</span>,
                description: chap.description || '--'
            };
        });

        if (chapterSearch) {
            const lowerQuery = chapterSearch.toLowerCase();
            return formattedChapters.filter(c => c.chapterName.toLowerCase().includes(lowerQuery) || c.status.toLowerCase().includes(lowerQuery));
        }
        return formattedChapters;
    }, [selectedSubjectId, chapterData, chapterSearch, activeChapterFilters]);

    const filterDefs = useMemo(() => {
        const getOpts = (k) => [...new Set(subjectList.map(d => d[k]))].sort().map(v => ({label:v, value:v}));
        return {
            institution: getOpts('institution'),
            course: getOpts('course'),
            level: getOpts('level'),
            programme: getOpts('programme'),
            batch: getOpts('batch'),
            class_name: getOpts('class_name'),
            subject: getOpts('subject')
        };
    }, [subjectList]);

    const chapterFilterDefs = useMemo(() => {
        const rawChapters = selectedSubjectId ? (chapterData[selectedSubjectId] || []) : [];
        const chpNoOpts = [...new Set(rawChapters.map(c => `Ch-${c.chapterNo}`))].sort().map(v => ({label:v, value:v}));
        const statusOpts = [...new Set(rawChapters.map(c => c.status))].sort().map(v => ({label: v, value: v}));

        return { 
            chapterNo: chpNoOpts,
            status: statusOpts 
        };
    }, [chapterData, selectedSubjectId]);

    return (
        <div className="p-6 bg-gray-50 min-h-screen space-y-6">
            <h1 className='atm_section-title'>Course Completion Panel</h1>
            <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
                <DynamicTable
                    data={subjectList}
                    columnOrder={['institution', 'course', 'level', 'programme', 'batch', 'class_name', 'subject', 'total_actual_hours', 'total_taken_hours', 'percent_completed']}
                    columnDisplayNameMap={{
                        institution: 'Institute', course: 'Course', level: 'Level', programme: 'Programme', 
                        batch: 'Batch', class_name: 'Class', subject: 'Subject', 
                        total_actual_hours: 'Actual Hours', total_taken_hours: 'Taken Hours', percent_completed: '% Completed'
                    }}
                    filterDefinitions={filterDefs}
                    activeFilters={activeFilters}
                    onFilterChange={(k, v) => setActiveFilters(p => ({...p, [k]: v}))}
                    onRowClickable={true}
                    onRowClick={(id) => {
                        setSelectedSubjectId(prev => prev === id ? null : id);
                        setSelectedChapterId(null);
                        setActiveChapterFilters({}); 
                    }}
                    selectedRowId={selectedSubjectId}
                    onSearch={(term) => setSubjectSearch(term)}
                    userRole={userRole}
                    onAddNew={null} 
                    unfilteredData={null}
                    title={'Course Completion Info'} 
                />
            </div>

            {selectedSubjectId && (
                <div className="ml-4 bg-white rounded-lg shadow-sm border-l-4 border-blue-500 animate-in fade-in slide-in-from-top-2">
                    <DynamicTable
                        data={chapterList}
                        columnOrder={['chapterNo', 'chapterName', 'description', 'actualHours', 'status', 'dateSchedule']}
                        columnDisplayNameMap={{
                            chapterNo: 'No', chapterName: 'Chapter Name', description: 'Description', actualHours: 'Actual Hrs', 
                            status: 'Status', dateSchedule: 'Scheduled Date'
                        }}
                        filterDefinitions={chapterFilterDefs}
                        activeFilters={activeChapterFilters}
                        onFilterChange={(k, v) => setActiveChapterFilters(p => ({...p, [k]: v}))}
                        onSearch={(term) => setChapterSearch(term)}
                        
                        onAddNew={handleAddNewClick}
                        onEdit={handleEditChapterAction}
                        onDelete={handleDeleteChapterAction}
                        
                        userRole="Teacher"
                        onRowClickable={true}
                        onRowClick={(id) => setSelectedChapterId(prev => prev === id ? null : id)}
                        selectedRowId={selectedChapterId}
                        unfilteredData={null}
                        title={'Chapters'}
                        customDescription={"** Manage your course chapters below. Click '+' to add a new chapter. **"}
                        pillColumns={['status']}
                        statusColorMap={CHAPTER_STATUS_COLORS}
                    />
                </div>
            )}

            {/* Reusable Dynamic Form Replacement */}
            <DynamicForm 
                isOpen={isFormOpen}
                mode={formMode}
                fieldsConfig={chapterFieldsConfig}
                initialData={editingChapter}
                onClose={() => setIsFormOpen(false)}
                onSubmit={handleSaveChapter}
            />
        </div>
    );
};

export default TeacherCompletionPage;