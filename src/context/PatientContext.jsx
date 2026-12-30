import { createContext, useContext, useState, useEffect } from 'react';
import { useAuth } from './AuthContext';

const PatientContext = createContext();

export const usePatients = () => {
    const context = useContext(PatientContext);

    if (!context) {
        throw new Error('usePatients must be used within a PatientProvider');
    }

    return context;
};

// Derives the Karnofsky category (cat1/cat2/cat3) from a saved numeric score.
// Needed because karnofskyCategory is a UI-only field (no DB column) that
// drives which score options are shown - it must be reconstructed on load.
const getKarnofskyCategory = (value) => {
    const v = Number(value);
    if (Number.isNaN(v)) return undefined;
    if (v >= 80) return 'cat1';
    if (v >= 50) return 'cat2';
    return 'cat3'; // covers 0-40
};

export const PatientProvider = ({ children }) => {
    const { currentUser } = useAuth();
    const [patients, setPatients] = useState([]);
    const [isLoading, setIsLoading] = useState(false);

    const [currentPatientForm, setCurrentPatientForm] = useState({
        id: null,
        status: 'completed',
        data: {},
        personalDetails: {},
        healthDetails: {},
        backgroundDetails: {},
        nutritionIntervention: {},
        anthropometric: {},
        miscellaneous: {},
        nutritionMonitoring: {}
    });

    // Fetch patients when doctor logs in
    useEffect(() => {
        if (currentUser && currentUser.id) {
            fetchPatients();
        } else {
            setPatients([]);
        }
    }, [currentUser]);

    const fetchPatients = async () => {
        if (!currentUser?.id) return;

        setIsLoading(true);

        try {
            const response = await fetch(
                `https://cancer-research-backend.onrender.com/api/patients/doctor/${currentUser.id}`
            );

            const data = await response.json();

            if (data.success) {
                // Only these columns are actually JSON in the MySQL patients table
                const jsonColumns = [
                    'monitoringDays',
                    'performanceStatusScale',
                    'typeOfTreatment',
                    'dietType',
                    'dieteticAssessmentType',
                    'nutritionPlanned',
                    'enteralNutritionType',
                    'nutritionalRiskTool',
                    'biochemicalEvaluation'
                ];

                const parsedPatients = data.patients.map(patient => {
                    const parsed = { ...patient };

                    jsonColumns.forEach(col => {
                        if (
                            parsed[col] !== null &&
                            parsed[col] !== undefined &&
                            typeof parsed[col] === 'string'
                        ) {
                            try {
                                parsed[col] = JSON.parse(parsed[col]);
                            } catch (e) {
                                console.warn(
                                    `Failed to parse ${col} for patient ${patient.id}:`,
                                    parsed[col]
                                );
                            }
                        }
                    });

                    return parsed;
                });

                setPatients(parsedPatients);
            }
        } catch (error) {
            console.error('Error fetching patients:', error);
        } finally {
            setIsLoading(false);
        }
    };

    const addPatient = async (patientFormData, status = 'completed') => {
        if (!currentUser?.id) {
            return {
                success: false,
                message: 'Not authenticated'
            };
        }

        // Use the flat data object as the primary source of truth
        const flattenedData = {
            ...patientFormData.data,
            primaryDiagnosis: '',
            neoplasmsOfOrgan: '',
            neoplasmsOfRegion: '',
            doctor_id: currentUser.id,
            status: status
        };

        // Remove UI-only helper field - karnofskyCategory has no DB column.
        // It only drives which options show in the Karnofsky picker; the
        // actual score is stored in karnofskyScaleValue.
        delete flattenedData.karnofskyCategory;

        const isUpdate =
            patientFormData.id !== null &&
            patientFormData.id !== undefined;

        const url = isUpdate
            ? `https://cancer-research-backend.onrender.com/api/patients/${patientFormData.id}`
            : 'https://cancer-research-backend.onrender.com/api/patients';

        const method = isUpdate ? 'PUT' : 'POST';

        try {
            // Send the entire object as JSON
            const response = await fetch(url, {
                method,
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(flattenedData)
            });

            const data = await response.json();

            if (data.success) {
                await fetchPatients();

                resetForm();

                return {
                    success: true,
                    patientId: isUpdate
                        ? patientFormData.id
                        : data.patientId
                };
            } else {
                return {
                    success: false,
                    message: data.message
                };
            }
        } catch (error) {
            console.error('Error saving patient:', error);

            return {
                success: false,
                message: 'Server connection failed'
            };
        }
    };

    const saveFormProgress = (section, data) => {
        setCurrentPatientForm(prev => {
            const updatedData = {
                ...prev.data,
                ...data
            };

            return {
                ...prev,
                data: updatedData,
                [section]: {
                    ...prev[section],
                    ...data
                }
            };
        });
    };

    const resetForm = () => {
        setCurrentPatientForm({
            id: null,
            status: 'completed',
            data: {},
            personalDetails: {},
            healthDetails: {},
            backgroundDetails: {},
            nutritionIntervention: {},
            anthropometric: {},
            miscellaneous: {},
            nutritionMonitoring: {}
        });
    };

    const editPatient = (patient) => {
    const karnofskyCategory =
        patient.karnofskyScaleValue !== undefined &&
        patient.karnofskyScaleValue !== null &&
        patient.karnofskyScaleValue !== ''
            ? getKarnofskyCategory(patient.karnofskyScaleValue)
            : undefined;

    // karnofskyScaleValue is stored as TEXT in MySQL, so it comes back as a
    // string (e.g. "70"). The option values in healthDetailsQuestions.js are
    // numbers, so we coerce here or the radio-group won't match the saved value.
    const karnofskyScaleValue =
        patient.karnofskyScaleValue !== undefined &&
        patient.karnofskyScaleValue !== null &&
        patient.karnofskyScaleValue !== ''
            ? Number(patient.karnofskyScaleValue)
            : patient.karnofskyScaleValue;

    const patientWithCategory = {
        ...patient,
        karnofskyCategory,
        karnofskyScaleValue
    };

    const sectionedData = {
        id: patient.id,
        status: patient.status || 'completed',
        data: { ...patientWithCategory },
        personalDetails: { ...patientWithCategory },
        healthDetails: { ...patientWithCategory },
        backgroundDetails: { ...patientWithCategory },
        nutritionIntervention: { ...patientWithCategory },
        anthropometric: { ...patientWithCategory },
        miscellaneous: { ...patientWithCategory },
        nutritionMonitoring: { ...patientWithCategory }
    };

    setCurrentPatientForm(sectionedData);
};

    return (
        <PatientContext.Provider
            value={{
                patients,
                currentPatientForm,
                addPatient,
                saveFormProgress,
                resetForm,
                editPatient,
                isLoading,
                refreshPatients: fetchPatients
            }}
        >
            {children}
        </PatientContext.Provider>
    );
};