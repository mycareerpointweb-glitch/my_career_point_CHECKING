import React, { useState, useMemo } from "react";
import '../../Styles/SuperAdmin/Batches.css'; 
import institutionsData from '../dummy.json'; 
import DynamicTable from "../Reusable/DynamicTable"; 
import DynamicForm from "../Reusable/DynamicForm"; 
import { FiDownload } from "react-icons/fi";

// =======================================================
// === 1. DATA FLATTENING LOGIC ===
// =======================================================
const flattenData = (rawData) => {
    const flatRows = [];
    
    // Helper maps
    const coursesRef = (rawData.courses_reference || []).reduce((acc, c) => ({...acc, [c.course_id]: c.course_name}), {});
    const batchesRef = (rawData.batches_reference || []).reduce((acc, b) => ({...acc, [b.batch_id]: b.batch_name}), {});

    (rawData.data || []).forEach(inst => {
        const instName = (rawData.institutions_reference || []).find(i => i.institution_id === inst.institution_id)?.name || inst.institution_id;

        (inst.courses || []).forEach(course => {
            const courseName = coursesRef[course.course_id] || course.course_id;

            (course.levels || []).forEach(level => {
                const levelName = level.level_name;
                const programmeName = "Default Package"; 

                (level.batches || []).forEach(batch => {
                    const batchName = batchesRef[batch.batch_id] || batch.batch_id;

                    (batch.classes || []).forEach(cls => {
                        // --- UPDATED: Date Mock Data ---
                        flatRows.push({
                            id: cls.class_id, 
                            institution: instName,
                            course: courseName,
                            level: levelName,
                            programme: programmeName,
                            batch: batchName,
                            class_name: cls.class_name,
                            // CHANGED: From Time to Date
                            start_date: "2024-01-01", 
                            end_date: "2024-06-30",   
                            timetable_status: Math.random() > 0.3 ? 'Available' : 'Pending',
                            file_link: `timetable_${cls.class_id}.pdf` 
                        });
                    });
                });
            });
        });
    });

    return flatRows;
};

// =======================================================
// === 2. MAIN COMPONENT ===
// =======================================================
const Timetable = ({ userRole, userName = "Current User" }) => { 
    // 1. Init Data
    const [allData] = useState(() => flattenData(institutionsData));
    
    // 2. Filter State
    const [activeFilters, setActiveFilters] = useState({});

    // 3. Modal State
    const [isFormOpen, setFormOpen] = useState(false);

    // 4. Generate Filter Definitions dynamically
    const filterDefinitions = useMemo(() => {
        const getOptions = (key) => {
            if (!allData) return [];
            const unique = [...new Set(allData.map(item => item[key]))].filter(Boolean).sort();
            return unique.map(val => ({ label: val, value: val }));
        };

        return {
            institution: getOptions('institution'),
            course: getOptions('course'),
            level: getOptions('level'),
            programme: getOptions('programme'),
            batch: getOptions('batch'),
            class_name: getOptions('class_name'), 
        };
    }, [allData]);

    // 5. Filter the Data
    const filteredData = useMemo(() => {
        return allData.filter(row => {
            return Object.keys(activeFilters).every(key => {
                if (!activeFilters[key]) return true;
                return row[key] === activeFilters[key];
            });
        });
    }, [allData, activeFilters]);

    // 6. Handle Filter Change
    const handleFilterChange = (key, value) => {
        setActiveFilters(prev => ({
            ...prev,
            [key]: value
        }));
    };

    // 7. Check if ALL filters are selected
    const areAllFiltersSelected = useMemo(() => {
        const requiredKeys = ['institution', 'course', 'level', 'programme', 'batch', 'class_name'];
        return requiredKeys.every(key => activeFilters[key] && activeFilters[key] !== '');
    }, [activeFilters]);

    // 8. Render Custom "Download" Column content
    const dataWithActions = filteredData.map(row => ({
        ...row,
        download_action: row.timetable_status === 'Available' ? (
            <button 
                className="batch_btn-secondary" 
                style={{ padding: '5px 10px', fontSize: '12px', display: 'flex', alignItems: 'center', gap: '5px' }}
                onClick={(e) => {
                    e.stopPropagation();
                    alert(`Downloading ${row.file_link}...`);
                }}
            >
                <FiDownload /> Download
            </button>
        ) : (
            <span style={{ color: '#999', fontSize: '12px', fontStyle: 'italic' }}>Pending Upload</span>
        )
    }));

    // 9. Configuration for Dynamic Form
    const timetableFormFields = [
        { name: 'institution', label: 'Institution', type: 'text-enter', readOnly: true, fullWidth: false },
        { name: 'course', label: 'Course', type: 'text-enter', readOnly: true, fullWidth: false },
        { name: 'level', label: 'Level', type: 'text-enter', readOnly: true, fullWidth: false },
        { name: 'programme', label: 'Programme', type: 'text-enter', readOnly: true, fullWidth: false },
        { name: 'batch', label: 'Batch', type: 'text-enter', readOnly: true, fullWidth: false },
        { name: 'class_name', label: 'Class', type: 'text-enter', readOnly: true, fullWidth: false },
        
        { name: 'uploaded_by', label: 'Uploaded By', type: 'text-enter', readOnly: true, fullWidth: true },
        
        { name: 'start_date', label: 'Timetable Start Date', type: 'date-start', required: true, fullWidth: false },
        { name: 'end_date', label: 'Timetable End Date', type: 'date-end', required: true, fullWidth: false },
        
        { 
            name: 'is_downloadable', 
            label: 'Allow Download?', 
            type: 'single-select', 
            options: [{label: 'Yes', value: 'yes'}, {label: 'No', value: 'no'}],
            required: true, 
            fullWidth: true 
        },
        
        { name: 'description', label: 'Description (Optional)', type: 'text-enter', required: false, fullWidth: true },
        
        { 
            name: 'timetable_file', 
            label: 'Timetable PDF', 
            type: 'file-upload', 
            required: true, 
            fileUploadLimit: 2 * 1024 * 1024, 
            fullWidth: true,
            hintText: "Upload PDF format only. Max size 2MB."
        }
    ];

    const initialFormData = {
        ...activeFilters, 
        uploaded_by: userName,
        is_downloadable: 'yes' 
    };

    const handleFormSubmit = (formData, mode) => {
        console.log("Submitting Timetable Data:", formData);
        alert("Timetable Uploaded Successfully!");
        setFormOpen(false);
    };

    // 10. Column Configuration for Table (Updated with Start/End Date)
    const columnOrder = [
        'institution', 
        'course', 
        'level', 
        'programme', 
        'batch', 
        'class_name', 
        'start_date',   // Changed from start_time
        'end_date',     // Changed from end_time
        'download_action'
    ];

    const columnDisplayNames = {
        institution: 'Institute',
        course: 'Course',
        level: 'Level',
        programme: 'Programme',
        batch: 'Batch',
        class_name: 'Class Name',
        start_date: 'Start Date', // Updated Label
        end_date: 'End Date',     // Updated Label
        download_action: 'Action'
    };

    return (
        <div className="batch_wrapper">
            <h1 className="batch_title">Timetable Management</h1>

            <DynamicTable
                title="Class Timetables"
                data={dataWithActions}
                columnOrder={columnOrder}
                columnDisplayNameMap={columnDisplayNames}
                
                // --- FILTERS ---
                filterDefinitions={filterDefinitions}
                activeFilters={activeFilters}
                onFilterChange={handleFilterChange}
                customDescription={userRole === "Super Admin" || userRole === "Admin" ? "** You can upload timetables for classes. Please ensure all filters are selected before uploading **" : null}

                // --- CONDITIONAL ADD NEW ---
                onAddNew={areAllFiltersSelected && userRole.toLowerCase() !== "teacher" ? () => setFormOpen(true) : null}
                
                unfilteredData={allData} 
                userRole={userRole} 
                onExcelFormat={userRole === "Super Admin" || userRole === "Admin" ? "/files/sample_timetable_format.xlsx" : null}
                onSearch={(query) => console.log("Searching:", query)}
            />

            <DynamicForm 
                isOpen={isFormOpen}
                mode="creation"
                fieldsConfig={timetableFormFields}
                initialData={initialFormData}
                onClose={() => setFormOpen(false)}
                onSubmit={handleFormSubmit}
            />
        </div>
    );
};

export default Timetable;