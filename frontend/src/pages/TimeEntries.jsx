import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import api from '../lib/api.js';
import { useState, useEffect } from 'react';
import { format } from 'date-fns';
import DatePicker from 'react-datepicker';
import 'react-datepicker/dist/react-datepicker.css';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { PencilIcon, TrashIcon } from '@heroicons/react/24/outline';

export default function TimeEntries() {
    const queryClient = useQueryClient();
    const [searchParams, setSearchParams] = useSearchParams();
    const navigate = useNavigate();
    const now = new Date();
    const today = format(now, 'yyyy-MM-dd');
    const [selectedDate, setSelectedDate] = useState(today);
    const [selectedStatus, setSelectedStatus] = useState('');
    const [assignedToMe, setAssignedToMe] = useState(true);
    const [dateTime, setDateTime] = useState(now);
    const [editingEntry, setEditingEntry] = useState(null);
    const { register, handleSubmit, reset, setValue, watch } = useForm({
        defaultValues: {
            date: format(now, "yyyy-MM-dd'T'HH:mm")
        }
    });
    const [isOpen, setIsOpen] = useState(false);

    // Check if task_id is in URL query params and open form
    useEffect(() => {
        const taskIdFromUrl = searchParams.get('task_id');
        if (taskIdFromUrl) {
            setIsOpen(true);
            setValue("task_id", parseInt(taskIdFromUrl));
            // Clear the task_id from URL after setting it
            const newSearchParams = new URLSearchParams(searchParams);
            newSearchParams.delete('task_id');
            navigate(`/time-entries${newSearchParams.toString() ? '?' + newSearchParams.toString() : ''}`, { replace: true });
        }
    }, [searchParams, setValue, navigate]);

    const { data: tasks } = useQuery({
        queryKey: ['tasks', 'assigned-to-me'],
        queryFn: async () => {
            const res = await api.get('/tasks/', { params: { assigned_to_me: true } });
            return res.data;
        }
    });

    const { data: timeEntries, isLoading } = useQuery({
        queryKey: ['time-entries', selectedDate, selectedStatus, assignedToMe],
        queryFn: async () => {
            const params = { date: selectedDate };
            if (selectedStatus) {
                params.status = selectedStatus;
            }
            if (assignedToMe) {
                params.own_entries = true;
            }
            const res = await api.get('/time-entries/', { params });
            return res.data;
        }
    });

    const mutation = useMutation({
        mutationFn: (newEntry) => api.post('/time-entries/', newEntry),
        onSuccess: () => {
            queryClient.invalidateQueries(['time-entries']);
            setIsOpen(false);
            reset();
            setEditingEntry(null);
            setDateTime(new Date()); // Reset to current time
        },
    });

    const updateMutation = useMutation({
        mutationFn: ({ id, data }) => api.put(`/time-entries/${id}`, data),
        onSuccess: () => {
            queryClient.invalidateQueries(['time-entries']);
            setIsOpen(false);
            reset();
            setEditingEntry(null);
            setDateTime(new Date()); // Reset to current time
        },
    });

    const updateTaskMutation = useMutation({
        mutationFn: ({ id, data }) => api.put(`/tasks/${id}`, data),
        onSuccess: () => {
            queryClient.invalidateQueries(['tasks']);
            queryClient.invalidateQueries(['time-entries']);
        },
    });

    const deleteMutation = useMutation({
        mutationFn: (id) => api.delete(`/time-entries/${id}`),
        onSuccess: () => {
            queryClient.invalidateQueries(['time-entries']);
        },
    });

    const onSubmit = (data) => {
        // Convert minutes to hours for API
        const hours = data.minutes ? parseFloat(data.minutes) / 60 : 0;
        const apiData = { ...data, hours };
        delete apiData.minutes;

        if (editingEntry) {
            // Update time entry
            const { task_status, ...timeEntryData } = apiData;
            updateMutation.mutate({ id: editingEntry.id, data: timeEntryData });

            // Update task status if changed
            if (data.task_status && editingEntry.task_id && editingEntry.task?.status !== data.task_status) {
                updateTaskMutation.mutate({
                    id: editingEntry.task_id,
                    data: { status: data.task_status }
                });
            }
        } else {
            mutation.mutate(apiData);
        }
    };

    const handleEdit = (entry) => {
        setEditingEntry(entry);
        const entryDate = new Date(entry.date);
        setDateTime(entryDate);
        setValue("task_id", entry.task_id);
        setValue("date", format(entryDate, "yyyy-MM-dd'T'HH:mm"));
        setValue("minutes", entry.hours ? Math.round(entry.hours * 60) : 0);
        setValue("description", entry.description || '');
        setValue("task_status", entry.task?.status || 'Planed');
        setIsOpen(true);
    };

    const handleDelete = (entry) => {
        if (window.confirm(`Are you sure you want to delete this time entry?`)) {
            deleteMutation.mutate(entry.id);
        }
    };

    const handleCancel = () => {
        setIsOpen(false);
        reset();
        setEditingEntry(null);
        setDateTime(new Date()); // Reset to current time
    };

    if (isLoading) return <div>Loading...</div>;

    return (
        <div>
            <div className="sm:flex sm:items-center">
                <div className="sm:flex-auto">
                    <h1 className="text-base font-semibold leading-6 text-gray-900">Time Entries</h1>
                    <p className="mt-2 text-sm text-gray-700">A list of your time entries.</p>
                </div>
                <div className="mt-4 sm:ml-16 sm:mt-0 sm:flex-none flex items-center gap-4 flex-wrap">
                    <label htmlFor="filter-date" className="block text-sm font-medium leading-6 text-gray-900">Date:</label>
                    <input
                        id="filter-date"
                        type="date"
                        value={selectedDate}
                        onChange={(e) => setSelectedDate(e.target.value)}
                        className="block rounded-md border-0 py-1.5 pl-3 pr-10 text-gray-900 ring-1 ring-inset ring-gray-300 focus:ring-2 focus:ring-inset focus:ring-indigo-600 sm:text-sm sm:leading-6"
                    />
                    <label htmlFor="filter-status" className="block text-sm font-medium leading-6 text-gray-900">Status:</label>
                    <select
                        id="filter-status"
                        value={selectedStatus}
                        onChange={(e) => setSelectedStatus(e.target.value)}
                        className="block rounded-md border-0 py-1.5 pl-3 pr-10 text-gray-900 ring-1 ring-inset ring-gray-300 focus:ring-2 focus:ring-inset focus:ring-indigo-600 sm:text-sm sm:leading-6"
                    >
                        <option value="">All Status</option>
                        <option value="Planed">Planed</option>
                        <option value="Doing">Doing</option>
                        <option value="Finish">Finish</option>
                    </select>
                    <div className="flex items-center">
                        <input
                            id="filter-assigned-to-me"
                            type="checkbox"
                            checked={assignedToMe}
                            onChange={(e) => setAssignedToMe(e.target.checked)}
                            className="h-4 w-4 rounded border-gray-300 text-indigo-600 focus:ring-indigo-600"
                        />
                        <label htmlFor="filter-assigned-to-me" className="ml-2 block text-sm font-medium leading-6 text-gray-900">
                            My Entries
                        </label>
                    </div>
                    <button
                        type="button"
                        onClick={() => {
                            setEditingEntry(null);
                            const now = new Date();
                            setDateTime(now);
                            setValue("date", format(now, "yyyy-MM-dd'T'HH:mm"));
                            reset();
                            setIsOpen(!isOpen);
                        }}
                        className="block w-full sm:w-auto rounded-md bg-indigo-600 px-4 py-3 sm:px-3 sm:py-2 text-center text-base sm:text-sm font-semibold text-white shadow-sm hover:bg-indigo-500 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600"
                    >
                        Log Time
                    </button>
                </div>
            </div>

            {isOpen && (
                <form onSubmit={handleSubmit(onSubmit)} className="mt-4 bg-gray-50 p-4 rounded-md shadow">
                    <h2 className="text-lg font-semibold mb-4 text-gray-900">
                        {editingEntry ? 'Edit Time Entry' : 'Add New Time Entry'}
                    </h2>
                    <div className="grid grid-cols-1 gap-x-6 gap-y-8 sm:grid-cols-6">
                        <div className="sm:col-span-3">
                            <label htmlFor="task_id" className="block text-sm font-medium leading-6 text-gray-900">Task</label>
                            <div className="mt-2">
                                <select {...register("task_id", { required: true })} className="block w-full rounded-md border-0 py-1.5 text-gray-900 shadow-sm ring-1 ring-inset ring-gray-300 focus:ring-2 focus:ring-inset focus:ring-indigo-600 sm:max-w-xs sm:text-sm sm:leading-6">
                                    <option value="">Select a task</option>
                                    {tasks?.filter(t => {
                                        if (t.status === 'Doing') return true;
                                        if (t.status === 'Planed') {
                                            const filterDateStr = format(dateTime, 'yyyy-MM-dd');
                                            return t.start_date && t.end_date && t.start_date <= filterDateStr && filterDateStr <= t.end_date;
                                        }
                                        return false;
                                    }).map(t => <option key={t.id} value={t.id}>{t.name} - {t.project?.name}</option>)}
                                </select>
                            </div>
                        </div>
                        <div className="sm:col-span-3">
                            <label htmlFor="date" className="block text-sm font-medium leading-6 text-gray-900">Date & Time</label>
                            <div className="mt-2">
                                <DatePicker
                                    selected={dateTime}
                                    onChange={(date) => {
                                        setDateTime(date);
                                        setValue("date", format(date, "yyyy-MM-dd'T'HH:mm"));
                                    }}
                                    showTimeSelect
                                    timeFormat="HH:mm"
                                    timeIntervals={15}
                                    dateFormat="yyyy-MM-dd HH:mm"
                                    className="block w-full rounded-md border-0 py-1.5 pl-3 pr-10 text-gray-900 shadow-sm ring-1 ring-inset ring-gray-300 placeholder:text-gray-400 focus:ring-2 focus:ring-inset focus:ring-indigo-600 sm:text-sm sm:leading-6"
                                    required
                                />
                            </div>
                        </div>
                        {editingEntry && (
                            <div className="sm:col-span-3">
                                <label htmlFor="task_status" className="block text-sm font-medium leading-6 text-gray-900">Task Status</label>
                                <div className="mt-2">
                                    <select {...register("task_status")} className="block w-full rounded-md border-0 py-1.5 text-gray-900 shadow-sm ring-1 ring-inset ring-gray-300 focus:ring-2 focus:ring-inset focus:ring-indigo-600 sm:max-w-xs sm:text-sm sm:leading-6">
                                        <option value="Planed">Planed</option>
                                        <option value="Doing">Doing</option>
                                        <option value="Finish">Finish</option>
                                    </select>
                                </div>
                            </div>
                        )}
                        <div className="sm:col-span-3">
                            <label htmlFor="minutes" className="block text-sm font-medium leading-6 text-gray-900">Minutes</label>
                            <div className="mt-2">
                                <input type="number" step="1" {...register("minutes", { required: true })} className="block w-full rounded-md border-0 py-1.5 text-gray-900 shadow-sm ring-1 ring-inset ring-gray-300 placeholder:text-gray-400 focus:ring-2 focus:ring-inset focus:ring-indigo-600 sm:text-sm sm:leading-6 text-right" />
                            </div>
                        </div>
                        <div className="sm:col-span-3">
                            <label htmlFor="description" className="block text-sm font-medium leading-6 text-gray-900">Description</label>
                            <div className="mt-2">
                                <input type="text" {...register("description")} className="block w-full rounded-md border-0 py-1.5 text-gray-900 shadow-sm ring-1 ring-inset ring-gray-300 placeholder:text-gray-400 focus:ring-2 focus:ring-inset focus:ring-indigo-600 sm:text-sm sm:leading-6" />
                            </div>
                        </div>
                    </div>
                    <div className="mt-6 flex items-center justify-end gap-x-6">
                        <button type="button" onClick={handleCancel} className="text-sm font-semibold leading-6 text-gray-900">Cancel</button>
                        <button type="submit" className="rounded-md bg-indigo-600 px-3 py-2 text-sm font-semibold text-white shadow-sm hover:bg-indigo-500 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600">
                            {editingEntry ? 'Update' : 'Save'}
                        </button>
                    </div>
                </form>
            )
            }

            <div className="mt-8 flow-root">
                <div className="-mx-4 -my-2 overflow-x-auto sm:-mx-6 lg:-mx-8">
                    <div className="inline-block min-w-full py-2 align-middle sm:px-6 lg:px-8">
                        <table className="min-w-full divide-y divide-gray-300">
                            <thead>
                                <tr>
                                    <th scope="col" className="py-3.5 pl-4 pr-3 text-left text-sm font-semibold text-gray-900 sm:pl-0">ID</th>
                                    <th scope="col" className="px-3 py-3.5 text-left text-sm font-semibold text-gray-900">Task</th>
                                    <th scope="col" className="px-3 py-3.5 text-left text-sm font-semibold text-gray-900">Project</th>
                                    <th scope="col" className="px-3 py-3.5 text-left text-sm font-semibold text-gray-900">Description</th>
                                    <th scope="col" className="px-3 py-3.5 text-left text-sm font-semibold text-gray-900">Date</th>
                                    <th scope="col" className="px-3 py-3.5 text-left text-sm font-semibold text-gray-900">Hours</th>
                                    <th scope="col" className="px-3 py-3.5 text-left text-sm font-semibold text-gray-900">Status</th>
                                    <th scope="col" className="relative py-3.5 pl-3 pr-4 sm:pr-0"><span className="sr-only">Actions</span></th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-200">
                                {timeEntries?.map((entry) => (
                                    <tr key={entry.id}>
                                        <td className="whitespace-nowrap py-4 pl-4 pr-3 text-sm font-medium text-gray-900 sm:pl-0">{entry.id}</td>
                                        <td className="whitespace-nowrap px-3 py-4 text-sm text-gray-500">{entry.task?.name || '-'}</td>
                                        <td className="whitespace-nowrap px-3 py-4 text-sm text-gray-500">{entry.task?.project?.name || '-'}</td>
                                        <td className="whitespace-nowrap px-3 py-4 text-sm text-gray-500">
                                            {entry.description ? (entry.description.length > 20 ? entry.description.slice(0, 20) + '...' : entry.description) : '-'}
                                        </td>
                                        <td className="whitespace-nowrap px-3 py-4 text-sm text-gray-500">
                                            {entry.date ? format(new Date(entry.date), 'yyyy-MM-dd HH:mm') : '-'}
                                        </td>
                                        <td className="whitespace-nowrap px-3 py-4 text-sm text-gray-500">{Number(entry.hours).toFixed(2)}</td>
                                        <td className="whitespace-nowrap px-3 py-4 text-sm text-gray-500">
                                            <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${entry.task?.status === 'Planed' ? 'bg-yellow-100 text-yellow-800' :
                                                entry.task?.status === 'Doing' ? 'bg-blue-100 text-blue-800' :
                                                    entry.task?.status === 'Finish' ? 'bg-green-100 text-green-800' :
                                                        'bg-gray-100 text-gray-800'
                                                }`}>
                                                {entry.task?.status || '-'}
                                            </span>
                                        </td>
                                        <td className="relative whitespace-nowrap py-4 pl-3 pr-4 text-right text-sm font-medium sm:pr-0">
                                            <button
                                                type="button"
                                                onClick={() => handleEdit(entry)}
                                                className="text-indigo-600 hover:text-indigo-900 mr-4"
                                                title="Edit"
                                            >
                                                <PencilIcon className="h-5 w-5" />
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() => handleDelete(entry)}
                                                className="text-red-600 hover:text-red-900"
                                                title="Delete"
                                            >
                                                <TrashIcon className="h-5 w-5" />
                                            </button>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>
        </div >
    );
}
