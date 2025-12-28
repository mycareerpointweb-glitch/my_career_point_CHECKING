import React, { useState, useEffect, useRef, useMemo } from "react";
import '../../Styles/SuperAdmin/Batches.css'; 
import institutionsData from '../dummy.json'; 
import DynamicTable from "../Reusable/DynamicTable"; 
import DynamicForm from "../Reusable/DynamicForm"; 

import {
    FiHome, FiX
} from "react-icons/fi";
import CardSlider from "../Reusable/CardSlider"; 

// =======================================================
// === 1. MOCK DATA CONSTANTS ===
// =======================================================
const MOCK_Programme = [
    { name: "Default Package", key: "Default_Package_id" },
    { name: "Sure pass", key: "Sure_pass_id" },
    { name: "Junior level", key: "Junior_level_id" },
    { name: "remastered pack", key: "remastered_pack_id" },
];

const MOCK_STUDENTS = [
    { label: "Alice Johnson", value: "stu_001" },
    { label: "Bob Smith", value: "stu_002" },
    { label: "Charlie Brown", value: "stu_003" },
    { label: "Diana Prince", value: "stu_004" },
    { label: "Evan Wright", value: "stu_005" },
    { label: "Fiona Gallagher", value: "stu_006" },
];

const BATCHES_COLUMN_ORDER = [
    'name',
    'active',
    'totalClasses',
    'totalSubjects',
    'assignedTeachersDisplay' 
];

// =======================================================
// === 2. DATA TRANSFORMATION LOGIC ===
// =======================================================
const getTeacherName = (id, teachersMap) => teachersMap[id]?.name || id;
const getSubjectName = (id, subjectsMap) => subjectsMap[id] || id;

const transformJSONData = (rawData) => {
    const mockInstitutions = (rawData.institutions_reference || []).map(inst => ({
        name: inst.name,
        id: inst.institution_id
    }));

    const teachersMap = (rawData.teachers_reference || []).reduce((acc, curr) => {
        acc[curr.teacher_id] = { name: curr.name, subjects: curr.subjects_taught_ids || [] };
        return acc;
    }, {});

    const subjectsMap = (rawData.subjects_reference || []).reduce((acc, curr) => {
        acc[curr.subject_id] = curr.subject_name;
        return acc;
    }, {});

    const coursesReference = rawData.courses_reference.reduce((acc, curr) => {
        acc[curr.course_id] = curr.course_name;
        return acc;
    }, {});

    const getTeachersForSubjects = (subjectIds) => {
        const teacherIds = new Set();
        for (const teacherId in teachersMap) {
            const teacher = teachersMap[teacherId];
            if (subjectIds.some(subId => teacher.subjects.includes(subId))) {
                teacherIds.add(teacherId);
            }
        }
        return Array.from(teacherIds);
    };

    let detailedInstRecords = rawData.data || [];
    const initialAllData = {};

    detailedInstRecords.forEach(inst_data => {
        const inst_id = inst_data.institution_id;
        initialAllData[inst_id] = { streams: [], courses: [], levels: {} };
        const processed_stream_ids = new Set();

        (inst_data.courses || []).forEach(course => {
            const stream_id = course.course_id;
            const stream_name = coursesReference[stream_id] || stream_id;

            if ((course.levels || []).length === 0) return;

            if (!processed_stream_ids.has(stream_id)) {
                initialAllData[inst_id].streams.push({ name: stream_name, id: stream_id });
                processed_stream_ids.add(stream_id);
            }

            (course.levels || []).forEach(level => {
                const level_name = level.level_name;
                const level_id = level.level_id;

                initialAllData[inst_id].courses.push({ stream: stream_name, name: level_name, id: level_id });

                const level_key = `${stream_name}_${level_name}`;

                if (!initialAllData[inst_id].levels[level_key]) {
                     const ProgrammeStructure = MOCK_Programme.reduce((acc, pkg) => {
                         acc[pkg.name] = [];
                         return acc;
                     }, {});
                     initialAllData[inst_id].levels[level_key] = ProgrammeStructure;
                }

                (level.batches || []).forEach(batch => {
                    const batch_name = rawData.batches_reference.find(b => b.batch_id === batch.batch_id)?.batch_name || batch.batch_id;
                    const classes = batch.classes || [];
                    const totalClasses = classes.length;
                    const is_active = totalClasses > 0;

                    const commonSubjects = batch.common_subjects_ids || [];
                    const specificSubjectsGroups = batch.specific_subjects_ids || {};
                    const specificSubjectsFlat = Object.values(specificSubjectsGroups).flat();
                    const allSubjectIds = Array.from(new Set([...commonSubjects, ...specificSubjectsFlat]));
                    const totalSubjects = allSubjectIds.length;
                    const assignedTeachers = getTeachersForSubjects(allSubjectIds);
                    const assignedTeachersNames = assignedTeachers.map(tId => getTeacherName(tId, teachersMap));

                    const batchData = {
                        name: batch_name,
                        id: batch.batch_id,
                        active: is_active ? 'Active' : 'Inactive', 
                        totalClasses: totalClasses,
                        totalSubjects: totalSubjects,
                        assignedTeachers: assignedTeachers, 
                        subjects: allSubjectIds, 
                        assignedTeachersDisplay: assignedTeachersNames.join(', '), 
                        classes: classes.map(c => {
                            const groupKey = c.class_name.split(' ').pop();
                            const classSpecificSubjects = specificSubjectsGroups[groupKey] || [];
                            const classSubjectsIds = Array.from(new Set([...commonSubjects, ...classSpecificSubjects]));
                            const classTeachersIds = getTeachersForSubjects(classSubjectsIds);

                            return {
                                ...c,
                                totalStudents: c.students_ids ? c.students_ids.length : 15, // Mock number if missing
                                subjectsIds: classSubjectsIds,
                                teachersIds: classTeachersIds,
                                class_name: c.class_name,
                                class_id: c.class_id,
                                description: "Standard class session", 
                                allSubjects: subjectsMap,
                                allTeachers: teachersMap,
                            };
                        }),
                        startTime: "09:00 AM", 
                        endTime: "01:00 PM", 
                        location: "Main Campus, Room 101", 
                        mode: "Hybrid", 
                        notes: "This batch focuses on advanced topics.",
                        description: "Standard batch description.",
                    };

                    initialAllData[inst_id].levels[level_key]["Default Package"].push(batchData);
                });
            });
        });
    });

    return { mockInstitutions, teachersMap, subjectsMap, initialAllData };
};

const { mockInstitutions, teachersMap, subjectsMap, initialAllData } = transformJSONData(institutionsData);


// =======================================================
// === 3. STUDENT DATA HELPER (REPLACED TIMETABLE) ===
// =======================================================
const generateMockStudentData = (classDetail, contextData) => {
    // Determine how many students to generate
    const studentCount = classDetail.totalStudents || 8; 
    
    return Array.from({ length: studentCount }, (_, i) => {
        const gender = i % 2 === 0 ? 'Male' : 'Female';
        const seed = `student_${classDetail.class_id}_${i}`;
        
        return {
            id: `stu_${classDetail.class_id}_${i}`,
            roll: `R-${202500 + i}`,
            // Render Profile Pic and Name together
            profile_name: (
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                    <img 
                        src={`https://api.dicebear.com/7.x/avataaars/svg?seed=${seed}`} 
                        alt="profile" 
                        style={{ 
                            width: '36px', 
                            height: '36px', 
                            borderRadius: '50%', 
                            border: '1px solid #e0e0e0',
                            backgroundColor: '#f8f9fa'
                        }}
                    />
                    <span style={{ fontWeight: 500 }}>{`Student Name ${i + 1}`}</span>
                </div>
            ),
            name_search: `Student Name ${i + 1}`, // hidden field for search if needed
            institution: contextData.institution || "N/A",
            course: contextData.course || "N/A",
            level: contextData.level || "N/A",
            programme: contextData.programme || "N/A",
            batch: contextData.batch || "N/A",
            class_name: classDetail.class_name,
            email: `student.${i+1}@example.com`,
            phone: `+91 98765 432${i < 10 ? '0'+i : i}`,
            gender: gender
        };
    });
};

const STUDENTS_COLUMN_ORDER = [
    'roll', 
    'profile_name', 
    'institution', 
    'course', 
    'level', 
    'programme', 
    'batch', 
    'class_name', 
    'email', 
    'phone', 
    'gender'
];

const STUDENTS_COLUMN_DISPLAY = {
    roll: 'Roll No',
    profile_name: 'Student Details',
    institution: 'Institution',
    course: 'Course',
    level: 'Level',
    programme: 'Programme',
    batch: 'Batch',
    class_name: 'Class',
    email: 'Email',
    phone: 'Phone',
    gender: 'Gender'
};

// =======================================================
// === 4. DYNAMIC FORM CONFIGURATIONS ===
// =======================================================

// --- Batch Form Configuration ---
const getBatchFormConfig = (mode, teacherOptions, subjectOptions) => {
    return [
        // --- READ-ONLY SECTION ---
        {
            name: 'institution',
            label: 'Institution',
            type: 'text-enter',
            readOnly: true,
            fullWidth: true,
            hintText: "Selected from dashboard"
        },
        {
            name: 'course',
            label: 'Course',
            type: 'text-enter',
            readOnly: true,
            hintText: "Selected from dashboard"
        },
        {
            name: 'level',
            label: 'Level',
            type: 'text-enter',
            readOnly: true,
            hintText: "Selected from dashboard"
        },
        {
            name: 'programme',
            label: 'Programme',
            type: 'text-enter',
            readOnly: true,
            fullWidth: true,
            hintText: "Selected from dashboard"
        },
        // --- EDITABLE FIELDS ---
        { 
            name: 'name', 
            label: 'Batch Name', 
            type: 'text-enter', 
            required: true, 
            fullWidth: true 
        },
        { 
            name: 'description', 
            label: 'Description', 
            type: 'text-enter', 
            required: false, 
            fullWidth: true,
        },
        // --- MULTI-SELECTS IN BATCH FORM ---
        {
            name: 'assignedTeachers', 
            label: 'Assign Teachers',
            type: 'multi-select',
            options: teacherOptions, 
            fullWidth: true,
            required: false,
            placeholder: "Select teachers for this batch"
        },
        {
            name: 'subjects', 
            label: 'Assign Subjects',
            type: 'multi-select',
            options: subjectOptions, 
            fullWidth: true,
            required: false,
            placeholder: "Select subjects for this batch"
        },
        // ----------------------------------------
        { 
            name: 'startTime', 
            label: 'Start Time', 
            type: 'time-start',
            required: true
        },
        { 
            name: 'endTime', 
            label: 'End Time', 
            type: 'time-end',
            required: true
        },
        {
            name: 'mode',
            label: 'Mode',
            type: 'single-select',
            options: [
                { label: 'Offline', value: 'Offline' },
                { label: 'Hybrid', value: 'Hybrid' },
                { label: 'Online', value: 'Online' },
            ],
            required: true
        },
        { 
            name: 'totalClasses', 
            label: 'Total Class Count', 
            type: 'number-limit', 
            numberLimit: 100,
            required: true 
        },
        { 
            name: 'location', 
            label: 'Location', 
            type: 'text-enter', 
            fullWidth: true 
        },
        { 
            name: 'notes', 
            label: 'Notes', 
            type: 'text-enter', 
            fullWidth: true 
        }
    ];
};

// --- Class Form Configuration ---
const getClassFormConfig = (studentOptions, teacherOptions) => {
    return [
        // --- READ ONLY INFO ---
        { name: 'institution', label: 'Institution', type: 'text-enter', readOnly: true, fullWidth: true },
        { name: 'course', label: 'Course', type: 'text-enter', readOnly: true },
        { name: 'level', label: 'Level', type: 'text-enter', readOnly: true },
        { name: 'programme', label: 'Programme', type: 'text-enter', readOnly: true, fullWidth: true },
        { name: 'batch', label: 'Batch Name', type: 'text-enter', readOnly: true, fullWidth: true },
        
        // --- EDITABLE CLASS INFO ---
        { 
            name: 'class_name', 
            label: 'Class Name', 
            type: 'text-enter', 
            required: true, 
            fullWidth: true 
        },
        { 
            name: 'description', 
            label: 'Description', 
            type: 'text-enter', 
            fullWidth: true,
            hintText: "Topic details or special instructions"
        },
        // --- NEW: TEACHERS FOR CLASS (ALONE) ---
        {
            name: 'teachers',
            label: 'Assign Class Teachers',
            type: 'multi-select',
            options: teacherOptions, 
            fullWidth: true,
            required: false,
            placeholder: "Select teachers for this class"
        },
        // --- ADD STUDENTS ---
        {
            name: 'students',
            label: 'Add Students',
            type: 'multi-select',
            options: studentOptions,
            fullWidth: true,
            required: false,
            placeholder: "Select students to add to this class"
        }
    ];
};

// --- Main Batches Component ---
const Batches = ({ userRole }) => {

    const coursesRef = useRef(null);
    const levelsRef = useRef(null);
    const ProgrammeRef = useRef(null);
    const batchesListRef = useRef(null);
    const classDetailsRef = useRef(null);

    const [allInstData] = useState(initialAllData);
    const [activeInstitutionId, setActiveInstitutionId] = useState(null);
    const [activeCourseCategory, setActiveCourseCategory] = useState(null);
    const [activeLevelCategory, setActiveLevelCategory] = useState(null);
    const [selectedPackageName, setSelectedPackageName] = useState(null);
    const [activeBatches, setActiveBatches] = useState([]);

    const [selectedBatch, setSelectedBatch] = useState(null);
    const [selectedClass, setSelectedClass] = useState(null);
    const [tableSearchTerm, setTableSearchTerm] = useState(''); 

    const [instSearchTerm, setInstSearchTerm] = useState("");
    const [courseSearchTerm, setCourseSearchTerm] = useState("");

    // --- BATCH FORM STATE ---
    const [formModalState, setFormModalState] = useState({ 
        isOpen: false, 
        mode: 'creation', 
        data: null,
        fieldsConfig: [] 
    });

    // --- CLASS FORM STATE ---
    const [classFormModalState, setClassFormModalState] = useState({
        isOpen: false,
        mode: 'creation',
        data: null
    });

    const [addInstitutionOpen, setAddInstitutionOpen] = useState(false);
    const [newInstitutionName, setNewInstitutionName] = useState("");

    // Derived States
    const currentInstData = useMemo(() => activeInstitutionId ? allInstData[activeInstitutionId] : null, [activeInstitutionId, allInstData]);

    const institutions = useMemo(() => mockInstitutions.filter(inst => inst.name.toLowerCase().includes(instSearchTerm.toLowerCase())
    ), [instSearchTerm]);

    const coursesForSelectedInst = useMemo(() => currentInstData?.streams.filter(s => s.name.toLowerCase().includes(courseSearchTerm.toLowerCase())
    ) || [], [currentInstData, courseSearchTerm]);

    const levelsForSelectedCourse = useMemo(() => currentInstData?.courses.filter(c => c.stream === activeCourseCategory) || [], [currentInstData, activeCourseCategory]);

    const ProgrammeForSelectedLevel = useMemo(() => {
        if (activeCourseCategory && activeLevelCategory && currentInstData) {
            const level_key = `${activeCourseCategory}_${activeLevelCategory}`;
            const ProgrammeObject = currentInstData.levels[level_key] || {};
            return Object.keys(ProgrammeObject);
        }
        return [];
    }, [currentInstData, activeCourseCategory, activeLevelCategory]);

    const classMap = useMemo(() => {
        if (selectedBatch) {
            return new Map(selectedBatch.classes.map(c => [c.class_id, c.class_name]));
        }
        return new Map();
    }, [selectedBatch]);

    const institutionMap = useMemo(() => new Map(institutions.map(inst => [inst.id, inst.name])), [institutions]);
    const activeCourseId = coursesForSelectedInst.find(c => c.course_id === activeCourseCategory)?.id || null;
    const courseMap = useMemo(() => new Map(coursesForSelectedInst.map(course => [course.id, course.name])), [coursesForSelectedInst]);
    const activeLevelId = levelsForSelectedCourse.find(l => l.name === activeLevelCategory)?.id || null;
    const levelMap = useMemo(() => new Map(levelsForSelectedCourse.map(level => [level.id, level.name])), [levelsForSelectedCourse]);
    const packageMap = useMemo(() => new Map(ProgrammeForSelectedLevel.map(pkg => [pkg, pkg])), [ProgrammeForSelectedLevel]);

    // --- Generate Options for Forms ---
    const allTeacherOptions = useMemo(() => {
        return Object.entries(teachersMap).map(([id, data]) => ({
            label: data.name,
            value: id
        }));
    }, []);

    const allSubjectOptions = useMemo(() => {
        return Object.entries(subjectsMap).map(([id, name]) => ({
            label: name,
            value: id
        }));
    }, []);


    // Scroll Effects
    const scrollToRef = (ref) => {
        if (ref.current) ref.current.scrollIntoView({ behavior: 'smooth', block: 'center' });
    };

    useEffect(() => { window.scrollTo(0, 0); }, []);
    useEffect(() => { if (activeInstitutionId) scrollToRef(coursesRef); }, [activeInstitutionId]);
    useEffect(() => { if (activeCourseCategory) scrollToRef(levelsRef); }, [activeCourseCategory]);
    useEffect(() => { if (activeLevelCategory) scrollToRef(ProgrammeRef); }, [activeLevelCategory]);
    useEffect(() => { if (selectedPackageName) setTimeout(() => scrollToRef(batchesListRef), 100); }, [selectedPackageName]);
    useEffect(() => { if (selectedBatch || selectedClass) setTimeout(() => scrollToRef(classDetailsRef), 100); }, [selectedBatch, selectedClass]);


    useEffect(() => {
        if (activeInstitutionId && activeCourseCategory && activeLevelCategory && currentInstData && selectedPackageName) {
            const level_key = `${activeCourseCategory}_${activeLevelCategory}`;
            const batches = currentInstData.levels[level_key]?.[selectedPackageName] || [];
            setActiveBatches(batches);
        } else {
            setActiveBatches([]);
        }
    }, [activeInstitutionId, activeCourseCategory, activeLevelCategory, selectedPackageName, currentInstData]);


    // Handlers
    const handleInstitutionSelect = (instId) => {
        setActiveInstitutionId(instId);
        setActiveCourseCategory(null);
        setActiveLevelCategory(null);
        setSelectedPackageName(null); 
        setActiveBatches([]);
        setSelectedBatch(null);
        setSelectedClass(null);
    };

    const handleCourseCategorySelect = (courseId) => {
        const courseName = institutionsData.courses_reference.find(c => c.course_id === courseId)?.course_name || courseId;
        if (activeCourseCategory === courseName) return;
        setActiveCourseCategory(courseName);
        setActiveLevelCategory(null);
        setSelectedPackageName(null); 
        setActiveBatches([]);
        setSelectedBatch(null);
        setSelectedClass(null);
    };

    const handleLevelCategorySelect = (levelId) => {
        const selectedLevel = levelsForSelectedCourse.find(l => l.id === levelId);
        const levelCategoryName = selectedLevel?.name || levelId;
        if (activeLevelCategory === levelCategoryName) return;
        setActiveLevelCategory(levelCategoryName);
        setSelectedPackageName(null); 
        setActiveBatches([]); 
        setSelectedBatch(null);
        setSelectedClass(null);
    };

    const handleProgrammeelect = (packageName) => {
        if (selectedPackageName === packageName) {
            setSelectedPackageName(null);
        } else {
            setSelectedPackageName(packageName);
        }
        setSelectedBatch(null);
        setSelectedClass(null);
    };

    const handleRowSelect = (batchId) => {
        const batch = activeBatches.find(b => b.id === batchId);
        if (selectedBatch?.id === batchId) {
            setSelectedBatch(null); 
            setSelectedClass(null);
        } else if (batch) {
            setSelectedBatch(batch);
            setSelectedClass(null); 
        }
    };

    const handleClassSelect = (classId) => {
        const selectedClassDetail = selectedBatch?.classes.find(c => c.class_id === classId);
        if (selectedClass?.class_id === classId) {
            setSelectedClass(null); 
        } else {
            setSelectedClass(selectedClassDetail); 
        }
    };

    const handleNewInstitutionSubmit = (e) => {
        e.preventDefault();
        setAddInstitutionOpen(false);
        setNewInstitutionName("");
    };

    // --- BATCH FORM HANDLERS ---
    
    const handleEditClick = (batchRow) => {
        setFormModalState({
            isOpen: true,
            mode: 'edition',
            fieldsConfig: getBatchFormConfig('edition', allTeacherOptions, allSubjectOptions),
            data: {
                ...batchRow,
                // Populate read-only fields
                institution: institutionMap.get(activeInstitutionId),
                course: activeCourseCategory,
                level: activeLevelCategory,
                programme: selectedPackageName,
            }
        });
    };

    const handleAddClick = () => {
        setFormModalState({
            isOpen: true,
            mode: 'creation',
            fieldsConfig: getBatchFormConfig('creation', allTeacherOptions, allSubjectOptions),
            data: {
                // Populate read-only fields
                institution: institutionMap.get(activeInstitutionId),
                course: activeCourseCategory,
                level: activeLevelCategory,
                programme: selectedPackageName,
                // Defaults
                name: "",
                description: "",
                assignedTeachers: [], 
                subjects: [], 
                startTime: "09:00 AM",
                endTime: "01:00 PM",
                mode: "Hybrid",
                totalClasses: 1,
                location: "",
                notes: ""
            }
        });
    };

    const handleBatchSubmit = (formData, mode) => {
        let updatedOrNewBatch = null;

        setActiveBatches(prevBatches => {
            if (mode === 'edition') {
                const originalBatch = prevBatches.find(b => b.id === formData.id);
                if (originalBatch) {
                    const assignedTeachersNames = (formData.assignedTeachers || []).map(tId => getTeacherName(tId, teachersMap));
                    const assignedTeachersDisplay = assignedTeachersNames.join(', ');

                    const updatedBatch = {
                        ...originalBatch, 
                        ...formData,
                        totalClasses: parseInt(formData.totalClasses, 10),
                        totalSubjects: (formData.subjects || []).length, 
                        assignedTeachersDisplay: assignedTeachersDisplay 
                    };
                    updatedOrNewBatch = updatedBatch; 
                    return prevBatches.map(b => b.id === formData.id ? updatedBatch : b);
                }
                return prevBatches;
            } else {
                const assignedTeachersNames = (formData.assignedTeachers || []).map(tId => getTeacherName(tId, teachersMap));
                
                const newBatch = {
                    ...formData,
                    id: `mock-batch-${Date.now()}`,
                    totalClasses: parseInt(formData.totalClasses, 10),
                    active: 'Active',
                    totalSubjects: (formData.subjects || []).length,
                    assignedTeachers: formData.assignedTeachers || [],
                    subjects: formData.subjects || [],
                    assignedTeachersDisplay: assignedTeachersNames.join(', '),
                    classes: [{
                        class_name: `${formData.name} - Class A`,
                        class_id: `mock-class-a-${Date.now()}`,
                        students_ids: [],
                        allSubjects: subjectsMap,
                        allTeachers: teachersMap,
                        subjectsIds: formData.subjects || [],
                        teachersIds: formData.assignedTeachers || [], 
                    }],
                };
                updatedOrNewBatch = newBatch;
                return [...prevBatches, newBatch];
            }
        });

        if (updatedOrNewBatch && selectedBatch?.id === updatedOrNewBatch.id) {
            setSelectedBatch(updatedOrNewBatch);
        }
        
        setFormModalState({ isOpen: false, mode: 'creation', data: null, fieldsConfig: [] });
    };

    // --- CLASS FORM HANDLERS ---
    
    const handleAddClassClick = () => {
        setClassFormModalState({
            isOpen: true,
            mode: 'creation',
            data: {
                // Read Only Data
                institution: institutionMap.get(activeInstitutionId),
                course: activeCourseCategory,
                level: activeLevelCategory,
                programme: selectedPackageName,
                batch: selectedBatch?.name,
                // Edit Data Defaults
                class_name: "",
                description: "",
                students: [],
                teachers: [] 
            }
        });
    };

    const handleClassFormSubmit = (formData, mode) => {
        if(!selectedBatch) return;

        const newClassId = `class_${Date.now()}`;
        const newClass = {
            class_id: newClassId,
            class_name: formData.class_name,
            description: formData.description,
            students_ids: formData.students || [],
            totalStudents: formData.students ? formData.students.length : 0,
            allSubjects: subjectsMap,
            allTeachers: teachersMap,
            subjectsIds: selectedBatch.subjects || ['sub_id_1'], 
            teachersIds: (formData.teachers && formData.teachers.length > 0) 
                        ? formData.teachers 
                        : (selectedBatch.assignedTeachers || ['teacher_id_1'])
        };

        setActiveBatches(prevBatches => {
            return prevBatches.map(b => {
                if(b.id === selectedBatch.id) {
                    const updatedClasses = [...b.classes, newClass];
                    const updatedBatch = {
                        ...b,
                        classes: updatedClasses,
                        totalClasses: updatedClasses.length
                    };
                    setSelectedBatch(updatedBatch);
                    return updatedBatch;
                }
                return b;
            });
        });

        setClassFormModalState({ isOpen: false, mode: 'creation', data: null });
    };

    const handleBatchDelete = (batchRow) => {
        setActiveBatches(prevBatches => prevBatches.filter(b => b.id !== batchRow.id));
        if (selectedBatch?.id === batchRow.id) {
            setSelectedBatch(null);
            setSelectedClass(null);
        }
    };

    const handleTableSearchChange = (query) => {
        setTableSearchTerm(query);
    };

    const filteredActiveBatches = useMemo(() => {
        if (!tableSearchTerm) return activeBatches;
        const query = tableSearchTerm.toLowerCase();
        return activeBatches.filter(batch => {
            return (
                batch.name.toLowerCase().includes(query) ||
                batch.assignedTeachersDisplay.toLowerCase().includes(query)
            );
        });
    }, [activeBatches, tableSearchTerm]);

    const batchColumnDisplayNameMap = useMemo(() => ({
        name: 'Batch Name',
        active: 'Status',
        totalClasses: 'Classes',
        totalSubjects: 'Subjects',
        assignedTeachersDisplay: 'Assigned Teachers',
    }), []);


    // --- Renderers ---
    const renderBatchesList = () => selectedPackageName && (
        <div ref={batchesListRef}>
                   <DynamicTable
                    data={filteredActiveBatches}
                    columnOrder={BATCHES_COLUMN_ORDER}
                    columnDisplayNameMap={batchColumnDisplayNameMap}
                    customDescription={"** Select Batches row to view no of CLASSES **"}
                    title="Batches" 
                    onEdit={handleEditClick}
                    userRole={userRole}
                    onDelete={handleBatchDelete}
                    onAddNew={handleAddClick}
                    onSearch={handleTableSearchChange}
                    onRowClick={handleRowSelect} 
                    selectedRowId={selectedBatch?.id} 
                    onRowClickable={true} 
                    pillColumns={['assignedTeachersDisplay']}
                />
        </div>
    );

    // --- REPLACED: Render Student Details instead of Timetable ---
    const renderClassDetails = () => selectedBatch && (
        <div ref={classDetailsRef}>
            <CardSlider
                institutes={classMap}
                title={`Classes`}
                icon_title="Classes"
                fromTabOf="Classes"
                onSelectInstitute={handleClassSelect}
                activeId={selectedClass?.class_id}
                showSearch={false}
                onAddButtonClick={handleAddClassClick}
            />
            
            {/* Display Students Table if class is selected */}
            {selectedClass && (
                <div style={{ marginTop: '20px' }}>
                     <DynamicTable
                        data={generateMockStudentData(selectedClass, {
                            institution: institutionMap.get(activeInstitutionId),
                            course: activeCourseCategory,
                            level: activeLevelCategory,
                            programme: selectedPackageName,
                            batch: selectedBatch.name
                        })}
                        columnOrder={STUDENTS_COLUMN_ORDER}
                        columnDisplayNameMap={STUDENTS_COLUMN_DISPLAY}
                        title={`Student Details - ${selectedClass.class_name}`}
                        onSearch={null} 
                        onAddNew={null}
                        userRole={'teacher'} // Allows editing if DynamicTable supports it
                    />
                </div>
            )}
        </div>
    );


    return (
        <div className="batch_wrapper">
            <h1 className="batch_title">Batch Management</h1>
            <CardSlider
                institutes={institutionMap}
                title='Institutions'
                icon_title="Institutions"
                onSelectInstitute={handleInstitutionSelect}
                fromTabOf="Batches"
                activeId={activeInstitutionId}
                searchTerm={instSearchTerm}
                onSearchChange={setInstSearchTerm}
                onAddButtonClick={() => setAddInstitutionOpen(true)}
            />
            
            {activeInstitutionId && (
                <div ref={coursesRef}>
                    <CardSlider
                        institutes={courseMap}
                        title='Courses'
                        icon_title="Courses"
                        fromTabOf="Batches"
                        onSelectInstitute={handleCourseCategorySelect}
                        activeId={activeCourseId}
                        searchTerm={courseSearchTerm}
                        onSearchChange={setCourseSearchTerm}
                    />
                </div>
            )}
            
            {activeCourseCategory && (
                <div ref={levelsRef}>
                    <CardSlider
                        institutes={levelMap}
                        title='Levels'
                        icon_title="Levels"
                        fromTabOf="Batches"
                        onSelectInstitute={handleLevelCategorySelect}
                        activeId={activeLevelId}
                    />
                </div>
            )}
            
            {activeLevelCategory && (
                <div ref={ProgrammeRef}>
                    <CardSlider
                        institutes={packageMap}
                        title='Programme'
                        icon_title="Programme"
                        fromTabOf="Batches"
                        onSelectInstitute={handleProgrammeelect}
                        activeId={selectedPackageName}
                    />
                </div>
            )}

            {renderBatchesList()}
            {renderClassDetails()}


            {addInstitutionOpen && (
                <div className="batch_modal batch_add-institution-modal">
                    <div className="batch_modal-content">
                        <div className="batch_modal-header">
                            <h3><FiHome /> Add New Institution</h3>
                            <FiX onClick={() => setAddInstitutionOpen(false)} className="batch_close-modal" />
                        </div>
                        <form onSubmit={handleNewInstitutionSubmit}>
                            <label htmlFor="instName">Institution Name <span className="required">*</span></label>
                            <input
                                id="instName"
                                name="instName"
                                type="text"
                                placeholder="e.g., Oxford High School"
                                value={newInstitutionName}
                                onChange={(e) => setNewInstitutionName(e.target.value)}
                                required
                            />
                            <div className="batch_modal-actions">
                                <button type="button" className="batch_btn-secondary" onClick={() => setAddInstitutionOpen(false)}>Cancel</button>
                                <button type="submit" className="batch_btn-primary">Add Institution</button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* --- BATCH FORM --- */}
            {formModalState.isOpen && (
                <DynamicForm
                    isOpen={formModalState.isOpen}
                    mode={formModalState.mode}
                    fieldsConfig={formModalState.fieldsConfig}
                    initialData={formModalState.data}
                    onClose={() => setFormModalState(prev => ({ ...prev, isOpen: false }))}
                    onSubmit={handleBatchSubmit}
                />
            )}

             {/* --- CLASS FORM --- */}
             {classFormModalState.isOpen && (
                <DynamicForm
                    isOpen={classFormModalState.isOpen}
                    mode={classFormModalState.mode}
                    fieldsConfig={getClassFormConfig(MOCK_STUDENTS, allTeacherOptions)}
                    initialData={classFormModalState.data}
                    onClose={() => setClassFormModalState(prev => ({ ...prev, isOpen: false }))}
                    onSubmit={handleClassFormSubmit}
                />
            )}

        </div>
    );
};

export default Batches;