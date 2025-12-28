import CardSlider from '../../Components/Reusable/CardSlider';
import React, { useState, useEffect, useMemo, useRef } from "react";
import institutionsData from '../dummy.json';
// -----------------------

import {
    FiSearch, FiX, FiEdit2, FiPlus, FiTrash2, FiAlertTriangle,
    FiHome, FiStar, FiLayers, FiBookOpen
} from "react-icons/fi";
import DynamicTable from '../Reusable/DynamicTable';
import DynamicForm from "../Reusable/DynamicForm"; // 1. Import DynamicForm

const MOCK_Programme = [
    { s_no: 1, name: "Default Package", id: "Default_Package_id", total_batches: 3, batch_names: ["Batch-Apr", "Batch-May", "Batch-Jun"] },
    { s_no: 2, name: "Sure Pass", id: "Sure_pass_id", total_batches: 2, batch_names: ["Batch-May", "Batch-Jun"] },
    { s_no: 3, name: "Junior Level", id: "Junior_level_id", total_batches: 4, batch_names: ["Batch-Jan", "Batch-Feb", "Batch-Mar", "Batch-Apr"] },
    { s_no: 4, name: "Remastered Pack", id: "remastered_pack_id", total_batches: 3, batch_names: ["Batch-Jul", "Batch-Aug", "Batch-Sep"] }
];

// --- Data Transformation (Kept largely the same) ---
const transformJSONData = (rawData) => {
    const mockInstitutions = (rawData.institutions_reference || []).map(inst => ({
        name: inst.name,
        id: inst.institution_id
    }));

    const coursesReference = rawData.courses_reference.reduce((acc, curr) => {
        acc[curr.course_id] = curr.course_name;
        return acc;
    }, {});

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
                    const batchData = { name: batch_name, id: batch.batch_id };
                    initialAllData[inst_id].levels[level_key][MOCK_Programme[0].name].push(batchData);
                });
            });
        });
    });

    return { mockInstitutions, initialAllData };
};

const { mockInstitutions, initialAllData } = transformJSONData(institutionsData);


// =======================================================
// === 2. DYNAMIC FORM CONFIGURATION ===
// =======================================================
const getProgrammeFormConfig = (mode) => {
    return [
        { 
            name: 'course', 
            label: 'Selected Course', 
            type: 'text-enter', 
            readOnly: true, // Non-editable
            fullWidth: true 
        },
        { 
            name: 'level', 
            label: 'Selected Level', 
            type: 'text-enter', 
            readOnly: true, // Non-editable
            fullWidth: true 
        },
        { 
            name: 'name', 
            label: 'Programme Name', 
            type: 'text-enter', 
            required: true, 
            fullWidth: true,
            hintText: "e.g., Sure Pass 2026"
        },
        { 
            name: 'id', 
            label: 'Programme ID', 
            type: 'text-enter', 
            required: false, // Optional
            hintText: "Optional unique identifier"
        },
        { 
            name: 'description', 
            label: 'Description', 
            type: 'text-enter', 
            required: false, // Optional
            fullWidth: true,
            hintText: "Brief details about this programme"
        }
    ];
};

// --- Main Programme Component ---
const Programme = ({ userRole }) => {
    const initialInstitutionId = mockInstitutions.length > 0 ? mockInstitutions[0].id : null;

    const [allInstData, setAllInstData] = useState(initialAllData);
    const [activeInstitutionId, setActiveInstitutionId] = useState(initialInstitutionId);
    const [activeCourseCategory, setActiveCourseCategory] = useState(null);
    const [activeLevelCategory, setActiveLevelCategory] = useState(null);

    // --- REPLACED: Simple modal state with Object for DynamicForm ---
    const [formModalState, setFormModalState] = useState({ 
        isOpen: false, 
        mode: 'creation', 
        data: null,
        oldName: null // Used to track renaming
    });

    const [ProgrammeearchTerm, setProgrammeearchTerm] = useState("");
    const [instSearchTerm, setInstSearchTerm] = useState("");
    const [courseSearchTerm, setCourseSearchTerm] = useState("");
    const [confirmDeletePackage, setConfirmDeletePackage] = useState(null);

    const currentInstData = useMemo(() => activeInstitutionId ? allInstData[activeInstitutionId] : null, [activeInstitutionId, allInstData]);
    const institutions = useMemo(() => mockInstitutions.filter(inst => inst.name.toLowerCase().includes(instSearchTerm.toLowerCase())), [instSearchTerm]);
    const coursesForSelectedInst = useMemo(() => currentInstData?.streams.filter(s => s.name.toLowerCase().includes(courseSearchTerm.toLowerCase())) || [], [currentInstData, courseSearchTerm]);
    const levelsForSelectedCourse = useMemo(() => currentInstData?.courses.filter(c => c.stream === activeCourseCategory) || [], [currentInstData, activeCourseCategory]);

    const coursesRef = useRef(null);
    const levelsRef = useRef(null);
    const ProgrammeRef = useRef(null);

    useEffect(() => {
        window.scrollTo({ top: 0, behavior: 'smooth' });
    }, []);

    const institutionMap = useMemo(() => new Map(institutions.map(inst => [inst.id, inst.name])), [institutions]);
    const courseMap = useMemo(() => new Map(coursesForSelectedInst.map(course => [course.name, course.name])), [coursesForSelectedInst]);
    const levelMap = useMemo(() => new Map(levelsForSelectedCourse.map(level => [level.name, level.name])), [levelsForSelectedCourse]);

    // DERIVED STATE FOR TABLE
    const ProgrammeForSelectedLevel = useMemo(() => {
        if (activeCourseCategory && activeLevelCategory && currentInstData) {
            const level_key = `${activeCourseCategory}_${activeLevelCategory}`;
            const ProgrammeObject = currentInstData.levels[level_key] || {};

            const packageRecords = Object.entries(ProgrammeObject).map(([packageName, batches], index) => {
                const batchNames = (batches || []).slice(0, 5).map(b => b.name);
                return {
                    s_no: index + 1,
                    name: packageName,
                    total_batches: batches.length, 
                    batch_names: batchNames.join(', '),
                    // Note: Current data structure doesn't store ID/Desc persistently, 
                    // but we pass them if they existed to the table.
                };
            }).filter(pkg =>
                pkg.name.toLowerCase().includes(ProgrammeearchTerm.toLowerCase())
            );

            return packageRecords;
        }
        return [];
    }, [currentInstData, activeCourseCategory, activeLevelCategory, ProgrammeearchTerm]);


    const scrollToRef = (ref) => {
        if (ref.current) {
            ref.current.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
    };

    // --- Handlers ---

    const handleCourseCategorySelect = (courseCategoryName) => {
        setActiveCourseCategory(courseCategoryName);
        setActiveLevelCategory(null);
        if (courseCategoryName) setTimeout(() => scrollToRef(levelsRef), 100);
    };

    const handleLevelCategorySelect = (levelCategoryName) => {
        setActiveLevelCategory(levelCategoryName);
        if (levelCategoryName) setTimeout(() => scrollToRef(ProgrammeRef), 100);
    };

    // --- 3. UPDATED ADD/EDIT HANDLERS FOR DYNAMIC FORM ---

    const handleAddPackageClick = () => {
        setFormModalState({
            isOpen: true,
            mode: 'creation',
            data: {
                // Pre-fill read-only fields
                course: activeCourseCategory,
                level: activeLevelCategory,
                name: '',
                id: '',
                description: ''
            },
            oldName: null
        });
    };

    const handleEditPackageClick = (pkgRow) => {
        // DynamicTable passes the full row object
        setFormModalState({
            isOpen: true,
            mode: 'edition',
            data: {
                course: activeCourseCategory,
                level: activeLevelCategory,
                name: pkgRow.name, // Pre-fill name
                // Since ID/Desc aren't in the simplified JSON structure, we leave them blank or mock them
                id: pkgRow.id || '', 
                description: pkgRow.description || ''
            },
            oldName: pkgRow.name // Store old name to handle renaming logic
        });
    };

    // --- 4. UPDATED SUBMIT HANDLER ---
    const handleProgrammeSubmit = (formData, mode) => {
        if (!activeCourseCategory || !activeLevelCategory || !activeInstitutionId) {
            console.error("Selection incomplete.");
            return;
        }

        const trimmedNewName = formData.name.trim();
        const level_key = `${activeCourseCategory}_${activeLevelCategory}`;
        const oldName = formModalState.oldName;

        let success = false;

        setAllInstData(prevData => {
            const newData = JSON.parse(JSON.stringify(prevData));
            const Programme = newData[activeInstitutionId].levels[level_key];
            const existingPackageNames = Object.keys(Programme).map(n => n.toLowerCase());

            if (mode === 'edition') {
                // EDITING (Rename logic)
                if (oldName && oldName !== trimmedNewName) {
                    if (existingPackageNames.includes(trimmedNewName.toLowerCase())) {
                        alert(`A package named "${trimmedNewName}" already exists.`);
                        return prevData;
                    }
                    // Move batches to new key
                    const batches = Programme[oldName] || [];
                    delete Programme[oldName];
                    Programme[trimmedNewName] = batches;
                }
                // Note: In a real app, you would also save formData.id and formData.description here
                // into the data structure.
            } else {
                // ADDING
                if (existingPackageNames.includes(trimmedNewName.toLowerCase())) {
                    alert(`A package named "${trimmedNewName}" already exists.`);
                    return prevData;
                }
                if (!Programme[trimmedNewName]) {
                    Programme[trimmedNewName] = [];
                }
            }
            success = true;
            return newData;
        });

        if (success) {
            setFormModalState({ isOpen: false, mode: 'creation', data: null, oldName: null });
        }
    };

    const handleDeletePackageClick = (packageName) => {
        setConfirmDeletePackage(packageName);
    };

    const handlePackageDeleteConfirm = (packageName) => {
        if (!activeCourseCategory || !activeLevelCategory || !activeInstitutionId) return;
        const level_key = `${activeCourseCategory}_${activeLevelCategory}`;

        setAllInstData(prevData => {
            const newData = JSON.parse(JSON.stringify(prevData));
            if (newData[activeInstitutionId]?.levels[level_key]?.[packageName]) {
                delete newData[activeInstitutionId].levels[level_key][packageName];
            }
            return newData;
        });
        setConfirmDeletePackage(null);
    };


    // --- JSX Rendering ---

    const renderCourseSelection = () => activeInstitutionId && (
             <div ref={coursesRef}>
                 <CardSlider
                     institutes={courseMap}
                     title='Courses'
                     icon_title="Courses"
                     onSelectInstitute={handleCourseCategorySelect}
                 />
             </div>
    );

    const renderLevelSelection = () => activeCourseCategory && (
             <div ref={levelsRef}>
                 <CardSlider
                     institutes={levelMap}
                     title='Levels'
                     icon_title="Levels"
                     fromTabOf="Programme"
                     onSelectInstitute={handleLevelCategorySelect}
                 />
             </div>
    );
        
    const renderProgrammeTable = () => activeLevelCategory && (
             <div ref={ProgrammeRef}>
                 <DynamicTable
                     data={ProgrammeForSelectedLevel} 
                     columnOrder={['s_no', 'name', 'total_batches', 'batch_names']}
                     onEdit={handleEditPackageClick} // Now passes the row object
                     onDelete={(pkg) => handleDeletePackageClick(pkg.name)}
                     onAddNew={handleAddPackageClick} // Opens DynamicForm
                     onSearch={setProgrammeearchTerm}
                     pillColumns={["batch_names"]}
                     title={'Programme'}
                     userRole={userRole}
                 />
             </div>
    );


    return (
        <div className="PM_batch_wrapper">
            <h1 className="PM_batch_title">Programme Management Panel</h1>

            {renderCourseSelection()}
            {renderLevelSelection()}
            {(activeInstitutionId && activeCourseCategory && activeLevelCategory) && renderProgrammeTable()}

            {/* --- 5. RENDER DYNAMIC FORM --- */}
            {formModalState.isOpen && (
                <DynamicForm
                    isOpen={formModalState.isOpen}
                    mode={formModalState.mode}
                    fieldsConfig={getProgrammeFormConfig(formModalState.mode)}
                    initialData={formModalState.data}
                    onClose={() => setFormModalState(prev => ({ ...prev, isOpen: false }))}
                    onSubmit={handleProgrammeSubmit}
                />
            )}

            {/* DELETE CONFIRMATION POPUP */}
            {confirmDeletePackage && (
                <div className=" PM_batch_modal-confirmation-overlay">
                    <div className="PM_batch_modal-content PM_batch_confirm-popup">
                        <FiAlertTriangle size={32} className="PM_batch_confirm-icon" />
                        <h4>Confirm Package Deletion</h4>
                        <p>Are you sure you want to delete the package: <strong>{confirmDeletePackage}</strong>?</p>
                        <div className="PM_batch_modal-actions">
                            <button className="PM_batch_btn-secondary" onClick={() => setConfirmDeletePackage(null)}>Cancel</button>
                            <button className="PM_batch_btn-delete" onClick={() => handlePackageDeleteConfirm(confirmDeletePackage)}>Confirm Delete</button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default Programme;