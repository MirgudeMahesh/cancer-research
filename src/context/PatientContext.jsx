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
            doctor_id: currentUser.id,
            status: status
        };

        // Remove UI-only helper field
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
        const sectionedData = {
            id: patient.id,
            status: patient.status || 'completed',

            data: {
                ...patient
            },

            personalDetails: {
                ...patient
            },

            healthDetails: {
                ...patient
            },

            backgroundDetails: {
                ...patient
            },

            nutritionIntervention: {
                ...patient
            },

            anthropometric: {
                ...patient
            },

            miscellaneous: {
                ...patient
            },

            nutritionMonitoring: {
                ...patient
            }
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