import React, { useState, useMemo, useEffect, useRef } from 'react';
import { FaUniversity } from 'react-icons/fa';
import institutionsData from '../dummy.json'; 
import '../../Styles/SuperAdmin/InstitutionsDashboard.css';
import DynamicTable from "../Reusable/DynamicTable";
import CardSlider from "../Reusable/CardSlider"; 
import DynamicForm from "../Reusable/DynamicForm"; 

// --- Reference Data Extraction ---
const availableAdmins = institutionsData.admins_reference || [];
const availableCoursesRef = institutionsData.courses_reference || [];
const adminRefMap = new Map(availableAdmins.map(ref => [ref.admin_id, ref.name]));

// --- Utility to Extract Batches ---
const getBatches = (instFullData) => {
    const batches = [];
    (instFullData.courses || []).forEach(course => {
        (course.levels || []).forEach(level => {
            (level.batches || []).forEach(batch => {
                const totalStudents = (batch.classes || []).reduce(
                    (sum, cls) => sum + (cls.students_ids ? cls.students_ids.length : 0), 0
                );
                batches.push({
                    id: batch.batch_id,
                    name: batch.batch_name || `Batch ${batch.batch_id}`,
                    course: course.course_id.toUpperCase(),
                    level: level.level_name,
                    totalStudents: totalStudents,
                });
            });
        });
    });
    return batches;
};

// --- Institution Details Panel Component ---
const InstitutionDetailsPanel = React.forwardRef(({ institution, instRawData, onClear }, ref) => {
    if (!institution || !instRawData) return null;

    const batchesList = getBatches(instRawData);
    const batchesColumnOrder = ['id', 'name', 'course_level', 'totalStudents'];
    
    const transformedBatchesList = batchesList.map(batch => ({
        id: batch.id,
        name: batch.name,
        course_level: `${batch.course} - ${batch.level}`,
        totalStudents: batch.totalStudents,
    }));
    
    const BatchesDynamicTable = () => (
        <DynamicTable 
            data={transformedBatchesList}
            columnOrder={batchesColumnOrder}
            title={'Available Batches'}
            onEdit={null}
            onDelete={null}
            onSearch={null}
            onAddNew={null}
            filterDefinitions={{}}
        />
    );

    return (
        <div ref={ref} className="inst_details_panel_container">
            <div className="inst_details_panel">
                <header className="inst_details_panel_header">
                    <h3 className="inst_details_title">Details for {institution.name}</h3>
                    <button className="inst_details_close_btn" onClick={onClear}>&times;</button>
                </header>
                
                <section className="inst_details_summary">
                    <p><strong>ID:</strong> {institution.id}</p>
                    <p><strong>Location:</strong> {institution.location}</p>
                    <p><strong>Admins:</strong> {institution.adminNamesList}</p>
                </section>

                <h4 className="inst_details_subtitle">Available Batches ({batchesList.length})</h4>
                
                {batchesList.length > 0 ? (
                    <div className="inst_batches_table_responsive">
                        <BatchesDynamicTable />
                    </div>
                ) : (
                    <p className="inst_no_results_small">No active batches found for this institution.</p>
                )}
            </div>
        </div>
    );
});

// --- Data Processing ---
const processInstitutionData = (rawData) => {
  const dataArray = rawData.data || [];
  const institutionRefMap = new Map(
    (rawData.institutions_reference || []).map(ref => [ref.institution_id, ref])
  );
  const adminRefMap = new Map(
    (rawData.admins_reference || []).map(ref => [ref.admin_id, ref.name])
  );
  
  if (!dataArray || dataArray.length === 0) return [];
  
  return dataArray.map(instData => {
    const ref = institutionRefMap.get(instData.institution_id) || {};
    
    let totalBatches = 0;
    let totalStudents = 0;
    const availableCourses = new Set();
    
    const adminNamesList = (instData.admins_ids || [])
        .map(id => adminRefMap.get(id))
        .filter(name => name)
        .join(', ');

    (instData.courses || []).forEach(course => {
      (course.levels || []).forEach(level => {
        if (course.course_id) {
            availableCourses.add(`${course.course_id.toUpperCase()} ${level.level_name || ''}`);
        }
        
        (level.batches || []).forEach(batch => {
          totalBatches++;
          const studentCount = (batch.classes || []).reduce(
            (sum, cls) => sum + (cls.students_ids ? cls.students_ids.length : 0), 0
          );
          totalStudents += studentCount;
        });
      });
    });
    
    const currentCourseIds = (instData.courses || []).map(c => c.course_id).filter(id => id);

    return {
      id: instData.institution_id,
      name: ref.name || `Unknown Institution (${instData.institution_id})`,
      location: ref.location || 'N/A',
      adminNamesList: adminNamesList || 'N/A',
      adminIds: instData.admins_ids || [], 
      courseIds: currentCourseIds, 
      totalBatches: totalBatches,
      totalStudents: totalStudents,
      coursesList: Array.from(availableCourses).join(', ') || 'No Courses Found', 
      rawInstData: instData 
    };
  });
};

const initialProcessedData = processInstitutionData(institutionsData);
const rawDataMap = new Map(initialProcessedData.map(inst => [inst.id, inst.rawInstData]));


// --- Configuration for Dynamic Form ---
const getInstitutionFormConfig = (mode) => {
    const adminOptions = availableAdmins.map(admin => ({
        label: admin.name,
        value: admin.admin_id
    }));

    const courseOptions = availableCoursesRef.map(course => ({
        label: course.course_name,
        value: course.course_id
    }));

    return [
        {
            name: 'profilePhoto',
            label: 'Profile Photo',
            type: 'file-upload',
            isProfileImage: true,
            required: false, 
            fullWidth: true, 
            fileUploadLimit: 2097152, 
            hintText: "Supported formats: JPG, PNG (Max 2MB)",
            descriptionText: "Upload the institution's logo."
        },
        {                                                                
            name: 'name', 
            label: 'Institution Name', 
            type: 'text-enter', 
            required: true, 
            fullWidth: true 
        },
        { 
            name: 'id', 
            label: 'Institution ID', 
            type: 'text-enter',
            required: false, 
            fixed: mode === 'edition', 
            hintText: "Enter custom ID or leave empty to auto-generate.",
            descriptionText: "Unique Identifier for the institution."
        },
        { 
            name: 'location', 
            label: 'Location / City', 
            type: 'text-enter', 
            required: true 
        },
        { 
            name: 'adminIds', 
            label: 'Admins', 
            type: 'multi-select', 
            options: adminOptions,
            required: false,
            fullWidth: true,
            hintText: "Select administrators for this institution."
        },
        { 
            name: 'courseIds', 
            label: 'Courses Offered', 
            type: 'multi-select', 
            options: courseOptions,
            required: false,
            fullWidth: true,
            hintText: "Select courses available at this institution."
        }
    ];
};

// --- Confirmation/Message Modal Component ---
const ConfirmationModal = ({ isOpen, onClose, onConfirm, title, message, isConfirmation, confirmText, institutionId }) => {
    if (!isOpen) return null;

    const handleConfirm = () => {
        onConfirm(institutionId);
        onClose();
    };

    return (
        <div className="inst_modal_overlay">
            <div className={`inst_modal_content inst_confirm_modal ${isConfirmation ? 'inst_delete_confirmation' : 'inst_save_message'}`}>
                <div className="inst_modal_header">
                    <h2 className="inst_modal_title">{title}</h2>
                    <button className="inst_modal_close" onClick={onClose}>&times;</button>
                </div>
                <div className="inst_form" style={{ padding: '20px' }}>
                    <p>{message}</p>
                    <div className="inst_modal_actions" style={{ position: 'relative', borderTop: 'none', padding: 0 }}>
                        {!isConfirmation && (
                             <button type="button" className="inst_btn_primary" onClick={onClose}>
                                OK
                            </button>
                        )}
                        {isConfirmation && (
                            <>
                                <button type="button" className="inst_btn_secondary" onClick={onClose}>
                                    Cancel
                                </button>
                                <button type="button" className="inst_action_btn inst_delete_btn" onClick={handleConfirm} style={{ padding: '8px 16px' }}>
                                    {confirmText || 'Confirm'}
                                </button>
                            </>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
};

// --- Main Dashboard Component ---
const InstitutionsDashboard = ({userRole}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [institutionsList, setInstitutionsList] = useState(initialProcessedData); 
  const [formModalState, setFormModalState] = useState({ isOpen: false, mode: 'add', data: null }); 
  const [confirmModalState, setConfirmModalState] = useState({ 
      isOpen: false, 
      title: '', 
      message: '', 
      isConfirmation: false, 
      confirmAction: () => {}, 
      confirmText: '',
      targetId: null, 
  });
  
  const [selectedInstitution, setSelectedInstitution] = useState(null);
  const detailsPanelRef = useRef(null);
  const INSTITUTIONS_COLUMN_ORDER = useMemo(() => ([
      'id', 
      'name', 
      'location', 
      'adminNamesList', 
      'coursesList', 
      'totalBatches', 
      'totalStudents'
  ]), []);
  const getInstitutionFromRow = (row) => institutionsList.find(inst => inst.id === (row.id || row));


  // --- Prepare Data for CardSlider ---
  const institutionsForSlider = useMemo(() => {
    const refs = institutionsData.institutions_reference || [];
    return new Map(refs.map(ref => [
        ref.institution_id, 
        { 
            name: ref.name, 
            image: ref.image 
        }
    ]));
  }, []);


  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);
  
  useEffect(() => {
      if (selectedInstitution && detailsPanelRef.current) {
          detailsPanelRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
  }, [selectedInstitution]);

  
  const handleEdit = (instRow) => {
    const inst = getInstitutionFromRow(instRow); 
    if(inst) {
        setFormModalState({ isOpen: true, mode: 'edition', data: inst });
    }
  };

  const handlePerformDelete = (id) => {
    setInstitutionsList(prevList => prevList.filter(inst => inst.id !== id));
    handleClearDetails(); 
    
    setConfirmModalState({
        isOpen: true,
        title: 'Institution Deleted',
        message: `Institution ID: ${id} has been successfully removed from the system.`,
        isConfirmation: false,
        confirmAction: () => {},
        confirmText: 'OK',
        targetId: null,
    });
  };

  const handleDelete = (instRow) => {
    const inst = getInstitutionFromRow(instRow); 
    if(!inst) return;
    
    setConfirmModalState({
        isOpen: true,
        title: 'Confirm Deletion',
        message: `Are you sure you want to delete "${inst.name}" (ID: ${inst.id})? This action cannot be undone.`,
        isConfirmation: true,
        confirmAction: handlePerformDelete, 
        confirmText: 'Delete Institution',
        targetId: inst.id,
    });
  };
  
  const handleViewBatches = (institution) => {
    if (selectedInstitution && selectedInstitution.id === institution.id) {
        setSelectedInstitution(null);
    } else {
        setSelectedInstitution(institution);
    }
  };

  const handleSliderSelect = (instId) => {
      if(!instId) {
          setSearchTerm('');
          setSelectedInstitution(null);
          return;
      }
      const inst = institutionsList.find(i => i.id === instId);
      if(inst) {
          handleViewBatches(inst);
      }
  };
  
  const handleClearDetails = () => {
      setSelectedInstitution(null);
  }

  const filteredInstitutions = useMemo(() => {
    if (!searchTerm) return institutionsList;
    const lowerCaseSearch = searchTerm.toLowerCase();

    return institutionsList.filter(inst => 
      inst.name.toLowerCase().includes(lowerCaseSearch) ||
      inst.location.toLowerCase().includes(lowerCaseSearch) ||
      inst.id.toLowerCase().includes(lowerCaseSearch) ||
      inst.coursesList.toLowerCase().includes(lowerCaseSearch) ||
      inst.adminNamesList.toLowerCase().includes(lowerCaseSearch)
    );
  }, [searchTerm, institutionsList]);

  const totalInstitutions = institutionsList.length;

  // --- Handlers ---
  
  const handleSaveInstitution = (formData, mode) => {
    const newAdminNamesList = (formData.adminIds || [])
        .map(id => adminRefMap.get(id))
        .filter(Boolean)
        .join(', ') || 'N/A';

    const newCoursesList = (formData.courseIds || [])
        .map(id => {
            const c = availableCoursesRef.find(cr => cr.course_id === id);
            return c ? c.course_name : null;
        })
        .filter(Boolean)
        .join(', ') || 'N/A';
    
    let message, title;
    const isEdit = mode === 'edition';
    
    if (isEdit) {
        setInstitutionsList(prevList => 
            prevList.map(inst => 
                inst.id === formData.id
                    ? {
                        ...inst,
                        name: formData.name,
                        location: formData.location,
                        adminNamesList: newAdminNamesList,
                        adminIds: formData.adminIds,
                        coursesList: newCoursesList, 
                        courseIds: formData.courseIds,
                      }
                    : inst
            )
        );
        title = 'Update Successful';
        message = `The institution "${formData.name}" has been updated successfully.`;
    } else {
        // --- AUTO GENERATION LOGIC ---
        let finalId = formData.id;
        // If user left it empty, generate one
        if (!finalId || finalId.trim() === '') {
             finalId = `INST_${Math.floor(1000 + Math.random() * 9000)}`;
        }

        const newInstitution = {
            id: finalId, // Use the resolved ID
            name: formData.name,
            location: formData.location,
            adminNamesList: newAdminNamesList,
            adminIds: formData.adminIds || [],
            coursesList: newCoursesList,
            courseIds: formData.courseIds || [],
            totalBatches: 0, 
            totalStudents: 0,
            rawInstData: {} 
        };
        setInstitutionsList([newInstitution, ...institutionsList]);
        title = 'Institution Added';
        message = `New institution "${formData.name}" has been added with ID: ${finalId}.`;
    }
    
    setConfirmModalState({
        isOpen: true,
        title: title,
        message: message,
        isConfirmation: false, 
        confirmAction: () => {},
        confirmText: 'OK',
        targetId: null,
    });
  };
  
  const handleAddNewInstitution = () => {
      setFormModalState({ 
          isOpen: true, 
          mode: 'creation', 
          // Start with Empty ID so user can choose to type or leave blank
          data: { id: '', adminIds: [], courseIds: [] } 
      });
  };

  const handleDynamicTableSearch = (query) => {
      setSearchTerm(query);
  };

  const rawDataForPanel = selectedInstitution ? rawDataMap.get(selectedInstitution.id) : null;
  
  const handleRowClick = (instId) => {
      const inst = getInstitutionFromRow({ id: instId }); 
      if(inst) {
        handleViewBatches(inst);
      }
  };


  return (
    <>
        <div className="inst_dashboard_container">
            <header className="inst_dashboard_header">
                <h1 className="inst_main_title">Institutions<FaUniversity /></h1>
                <p className="inst_total_count">
                    Total Institutions: <span className="inst_count_value">{totalInstitutions}</span>
                </p>
            </header>

             {/* --- SLIDER --- */}
             <CardSlider 
                title="Institutions" 
                institutes={institutionsForSlider}
                onSelectInstitute={handleSliderSelect} 
                icon_title="Institutions"
                searchBar={false} 
            />

             <DynamicTable
                    data={filteredInstitutions}
                    columnOrder={INSTITUTIONS_COLUMN_ORDER}
                    title="Institutions"
                    userRole={userRole}
                    
                    onEdit={handleEdit}
                    onDelete={handleDelete}
                    
                    onSearch={handleDynamicTableSearch}
                    onAddNew={handleAddNewInstitution}
                    
                    unfilteredData={institutionsList}  
                    
                    onRowClickable={true}
                    onRowClick={handleRowClick}
                    selectedRowId={selectedInstitution ? selectedInstitution.id : null}
                    
                    pillColumns={['adminNamesList', 'coursesList']}
                />
            
            <InstitutionDetailsPanel
                ref={detailsPanelRef}
                institution={selectedInstitution}
                instRawData={rawDataForPanel}
                onClear={handleClearDetails}
            />

            {/* --- FORM MODAL --- */}
            {formModalState.isOpen && (
                <DynamicForm
                    isOpen={formModalState.isOpen}
                    mode={formModalState.mode}
                    // Pass mode so we can fix the ID field only during edition
                    fieldsConfig={getInstitutionFormConfig(formModalState.mode)}
                    initialData={formModalState.data}
                    onClose={() => setFormModalState({ isOpen: false, mode: 'creation', data: null })}
                    onSubmit={handleSaveInstitution}
                />
            )}
            
            <ConfirmationModal 
                isOpen={confirmModalState.isOpen}
                onClose={() => setConfirmModalState(prev => ({ ...prev, isOpen: false }))}
                onConfirm={confirmModalState.confirmAction}
                title={confirmModalState.title}
                message={confirmModalState.message}
                isConfirmation={confirmModalState.isConfirmation}
                confirmText={confirmModalState.confirmText}
                institutionId={confirmModalState.targetId}
            />

        </div>
    </>
  );
};

export default InstitutionsDashboard;