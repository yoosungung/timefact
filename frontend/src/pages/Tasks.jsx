import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import api from '../lib/api.js';
import { useState, useEffect } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { PencilIcon, TrashIcon } from '@heroicons/react/24/outline';
import DatePicker from 'react-datepicker';
import 'react-datepicker/dist/react-datepicker.css';
import { format } from 'date-fns';

export default function Tasks() {
    const queryClient = useQueryClient();
    const navigate = useNavigate();
    const { register, handleSubmit, reset, setValue, watch } = useForm();
    const [searchParams, setSearchParams] = useSearchParams();
    const [isOpen, setIsOpen] = useState(false);
    const [editingTask, setEditingTask] = useState(null);
    const [selectedProjectId, setSelectedProjectId] = useState('');
    const [selectedAssignees, setSelectedAssignees] = useState([]);
    const [assignedToMeOnly, setAssignedToMeOnly] = useState(true);
    const [selectedStatus, setSelectedStatus] = useState('');
    const [startDate, setStartDate] = useState(null);
    const [endDate, setEndDate] = useState(null);

    // Initialize selectedProjectId from URL query parameter
    useEffect(() => {
        const projectIdFromUrl = searchParams.get('project_id');
        if (projectIdFromUrl) {
            setSelectedProjectId(projectIdFromUrl);
        }
    }, [searchParams]);

    // Set project_id in form when filter project is selected and form opens
    useEffect(() => {
        if (isOpen && selectedProjectId && !editingTask) {
            setValue("project_id", parseInt(selectedProjectId));
        }
    }, [isOpen, selectedProjectId, editingTask, setValue]);

    // Fetch Projects for dropdown
    const { data: projects } = useQuery({
        queryKey: ['projects'],
        queryFn: async () => {
            const res = await api.get('/projects/');
            return res.data;
        }
    });

    // Fetch Users for assignees dropdown
    const { data: users } = useQuery({
        queryKey: ['users'],
        queryFn: async () => {
            const res = await api.get('/users/');
            return res.data;
        }
    });

    const { data: tasks, isLoading } = useQuery({
        queryKey: ['tasks', selectedProjectId, assignedToMeOnly, selectedStatus],
        queryFn: async () => {
            const params = {};
            if (selectedProjectId) {
                params.project_id = selectedProjectId;
            }
            if (assignedToMeOnly) {
                params.assigned_to_me = true;
            }
            if (selectedStatus) {
                params.status = selectedStatus;
            }
            const res = await api.get('/tasks/', { params });
            return res.data;
        }
    });

    const mutation = useMutation({
        mutationFn: (newTask) => api.post('/tasks/', newTask),
        onSuccess: () => {
            queryClient.invalidateQueries(['tasks']);
            setIsOpen(false);
            setEditingTask(null);
            setStartDate(null);
            setEndDate(null);
            reset();
        },
    });

    const updateMutation = useMutation({
        mutationFn: ({ id, data }) => api.put(`/tasks/${id}`, data),
        onSuccess: () => {
            queryClient.invalidateQueries(['tasks']);
            setIsOpen(false);
            setEditingTask(null);
            setStartDate(null);
            setEndDate(null);
            reset();
        },
    });

    const deleteMutation = useMutation({
        mutationFn: (id) => api.delete(`/tasks/${id}`),
        onSuccess: () => {
            queryClient.invalidateQueries(['tasks']);
        },
    });

    const handleAssigneeChange = (userId, checked) => {
        const userIdNum = parseInt(userId);
        if (checked) {
            setSelectedAssignees([...selectedAssignees, userIdNum]);
        } else {
            setSelectedAssignees(selectedAssignees.filter(id => id !== userIdNum));
        }
    };

    const onSubmit = (data) => {
        const taskData = {
            ...data,
            assignee_ids: selectedAssignees
        };
        if (startDate) {
            taskData.start_date = format(startDate, 'yyyy-MM-dd');
        }
        if (endDate) {
            taskData.end_date = format(endDate, 'yyyy-MM-dd');
        }
        if (editingTask) {
            updateMutation.mutate({
                id: editingTask.id,
                data: taskData
            });
        } else {
            mutation.mutate(taskData);
        }
    };

    const handleEdit = (task) => {
        setEditingTask(task);
        setValue('name', task.name);
        setValue('description', task.description || '');
        setValue('project_id', task.project_id);
        setValue('estimated_hours', task.estimated_hours || '');
        setValue('story_point', task.story_point || 1);
        setValue('status', task.status || 'Planed');
        if (task.start_date) {
            setStartDate(new Date(task.start_date));
            setValue('start_date', task.start_date);
        } else {
            setStartDate(null);
        }
        if (task.end_date) {
            setEndDate(new Date(task.end_date));
            setValue('end_date', task.end_date);
        } else {
            setEndDate(null);
        }
        const assigneeIds = task.assignees?.map(a => a.id) || [];
        setSelectedAssignees(assigneeIds);
        setIsOpen(true);
    };

    const handleCancel = () => {
        setIsOpen(false);
        setEditingTask(null);
        setSelectedAssignees([]);
        setStartDate(null);
        setEndDate(null);
        reset();
    };

    const handleDelete = (task) => {
        if (window.confirm(`Are you sure you want to delete task "${task.name}"?`)) {
            deleteMutation.mutate(task.id);
        }
    };

    if (isLoading) return <div>Loading...</div>;

    return (
        <div>
            <div className="sm:flex sm:items-center">
                <div className="sm:flex-auto">
                    <h1 className="text-base font-semibold leading-6">Tasks</h1>
                    <p className="mt-2 text-sm text-gray-900">A list of all tasks.</p>
                </div>
                <div className="mt-4 sm:ml-16 sm:mt-0 sm:flex-none flex items-center gap-4 flex-wrap">
                    <label className="flex items-center gap-2 text-sm text-gray-900">
                        <input
                            type="checkbox"
                            checked={assignedToMeOnly}
                            onChange={(e) => setAssignedToMeOnly(e.target.checked)}
                            className="h-4 w-4 rounded border-gray-300 text-indigo-600 focus:ring-indigo-600"
                        />
                        <span>Assigned to me</span>
                    </label>
                    <label htmlFor="filter-project" className="text-sm text-gray-900">Project:</label>
                    <select
                        id="filter-project"
                        value={selectedProjectId}
                        onChange={(e) => setSelectedProjectId(e.target.value)}
                        className="block rounded-md border-0 py-1.5 pl-3 pr-10 text-gray-900 ring-1 ring-inset ring-gray-300 focus:ring-2 focus:ring-inset focus:ring-indigo-600 sm:text-sm sm:leading-6"
                    >
                        <option value="">All Projects</option>
                        {projects?.filter(p => p.is_active).map(p => (
                            <option key={p.id} value={p.id}>{p.name}</option>
                        ))}
                    </select>
                    <label htmlFor="filter-status" className="text-sm text-gray-900">Status:</label>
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
                    <button
                        type="button"
                        onClick={() => {
                            setEditingTask(null);
                            setSelectedAssignees([]);
                            setStartDate(null);
                            setEndDate(null);
                            reset();
                            setIsOpen(!isOpen);
                            if (selectedProjectId && !isOpen) {
                                setTimeout(() => {
                                    setValue("project_id", parseInt(selectedProjectId));
                                }, 0);
                            }
                        }}
                        className="block w-full sm:w-auto rounded-md bg-indigo-600 px-4 py-3 sm:px-3 sm:py-2 text-center text-base sm:text-sm font-semibold text-white shadow-sm hover:bg-indigo-500 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600"
                    >
                        Add Task
                    </button>
                </div>
            </div>

            {isOpen && (
                <form onSubmit={handleSubmit(onSubmit)} className="mt-4 bg-gray-50 p-4 rounded-md shadow">
                    <h2 className="text-lg font-semibold mb-4">
                        {editingTask ? 'Edit Task' : 'Add New Task'}
                    </h2>
                    <div className="grid grid-cols-1 gap-x-6 gap-y-8 sm:grid-cols-6">
                        <div className="sm:col-span-3">
                            <label htmlFor="name" className="block text-sm font-medium leading-6">Task Name</label>
                            <div className="mt-2">
                                <input type="text" {...register("name", { required: true })} className="block w-full rounded-md border-0 py-1.5 text-gray-900 shadow-sm ring-1 ring-inset ring-gray-300 placeholder:text-gray-400 focus:ring-2 focus:ring-inset focus:ring-indigo-600 sm:text-sm sm:leading-6" />
                            </div>
                        </div>
                        <div className="sm:col-span-3">
                            <label htmlFor="description" className="block text-sm font-medium leading-6">Description</label>
                            <div className="mt-2">
                                <input type="text" {...register("description")} className="block w-full rounded-md border-0 py-1.5 text-gray-900 shadow-sm ring-1 ring-inset ring-gray-300 placeholder:text-gray-400 focus:ring-2 focus:ring-inset focus:ring-indigo-600 sm:text-sm sm:leading-6" />
                            </div>
                        </div>
                        <div className="sm:col-span-3">
                            <label htmlFor="project_id" className="block text-sm font-medium leading-6">Project</label>
                            <div className="mt-2">
                                <select {...register("project_id", { required: true })} className="block w-full rounded-md border-0 py-1.5 text-gray-900 shadow-sm ring-1 ring-inset ring-gray-300 focus:ring-2 focus:ring-inset focus:ring-indigo-600 sm:max-w-xs sm:text-sm sm:leading-6">
                                    <option value="">Select a project</option>
                                    {projects?.filter(p => p.is_active).map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
                                </select>
                            </div>
                        </div>
                        <div className="sm:col-span-3">
                            <label htmlFor="estimated_hours" className="block text-sm font-medium leading-6 text-gray-900">Est. Hours</label>
                            <div className="mt-2">
                                <input type="number" step="0.01" {...register("estimated_hours")} className="block w-full rounded-md border-0 py-1.5 text-gray-900 shadow-sm ring-1 ring-inset ring-gray-300 placeholder:text-gray-400 focus:ring-2 focus:ring-inset focus:ring-indigo-600 sm:text-sm sm:leading-6 text-right" />
                            </div>
                        </div>
                        <div className="sm:col-span-3">
                            <label htmlFor="story_point" className="block text-sm font-medium leading-6 text-gray-900">Story Point</label>
                            <div className="mt-2">
                                <input type="number" {...register("story_point")} className="block w-full rounded-md border-0 py-1.5 text-gray-900 shadow-sm ring-1 ring-inset ring-gray-300 placeholder:text-gray-400 focus:ring-2 focus:ring-inset focus:ring-indigo-600 sm:text-sm sm:leading-6 text-right" />
                            </div>
                        </div>
                        <div className="sm:col-span-3">
                            <label htmlFor="status" className="block text-sm font-medium leading-6 text-gray-900">Status</label>
                            <div className="mt-2">
                                <select {...register("status")} className="block w-full rounded-md border-0 py-1.5 text-gray-900 shadow-sm ring-1 ring-inset ring-gray-300 focus:ring-2 focus:ring-inset focus:ring-indigo-600 sm:max-w-xs sm:text-sm sm:leading-6">
                                    <option value="Planed">Planed</option>
                                    <option value="Doing">Doing</option>
                                    <option value="Finish">Finish</option>
                                </select>
                            </div>
                        </div>
                        <div className="sm:col-span-3">
                            <label htmlFor="start_date" className="block text-sm font-medium leading-6 text-gray-900">Start Date</label>
                            <div className="mt-2">
                                <DatePicker
                                    selected={startDate}
                                    onChange={(date) => {
                                        setStartDate(date);
                                        if (date) {
                                            setValue("start_date", format(date, 'yyyy-MM-dd'));
                                        } else {
                                            setValue("start_date", '');
                                        }
                                    }}
                                    dateFormat="yyyy-MM-dd"
                                    className="block w-full rounded-md border-0 py-1.5 pl-3 pr-10 text-gray-900 shadow-sm ring-1 ring-inset ring-gray-300 placeholder:text-gray-400 focus:ring-2 focus:ring-inset focus:ring-indigo-600 sm:text-sm sm:leading-6"
                                    isClearable
                                />
                            </div>
                        </div>
                        <div className="sm:col-span-3">
                            <label htmlFor="end_date" className="block text-sm font-medium leading-6 text-gray-900">End Date</label>
                            <div className="mt-2">
                                <DatePicker
                                    selected={endDate}
                                    onChange={(date) => {
                                        setEndDate(date);
                                        if (date) {
                                            setValue("end_date", format(date, 'yyyy-MM-dd'));
                                        } else {
                                            setValue("end_date", '');
                                        }
                                    }}
                                    dateFormat="yyyy-MM-dd"
                                    className="block w-full rounded-md border-0 py-1.5 pl-3 pr-10 text-gray-900 shadow-sm ring-1 ring-inset ring-gray-300 placeholder:text-gray-400 focus:ring-2 focus:ring-inset focus:ring-indigo-600 sm:text-sm sm:leading-6"
                                    isClearable
                                />
                            </div>
                        </div>
                        <div className="sm:col-span-6">
                            <label className="block text-sm font-medium leading-6 text-gray-900 mb-2">Assignees</label>
                            <div className="mt-2 max-h-48 overflow-y-auto border border-gray-300 rounded-md p-3">
                                {users?.filter(u => u.is_active).map(u => (
                                    <div key={u.id} className="flex items-center py-1">
                                        <input
                                            type="checkbox"
                                            id={`assignee_${u.id}`}
                                            checked={selectedAssignees.includes(u.id)}
                                            onChange={(e) => handleAssigneeChange(u.id, e.target.checked)}
                                            className="h-4 w-4 rounded border-gray-300 text-indigo-600 focus:ring-indigo-600"
                                        />
                                        <label htmlFor={`assignee_${u.id}`} className="ml-2 text-sm text-gray-900 cursor-pointer">
                                            {u.email} {u.full_name ? `(${u.full_name})` : ''}
                                        </label>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>
                    <div className="mt-6 flex items-center justify-end gap-x-6">
                        <button type="button" onClick={handleCancel} className="text-sm font-semibold leading-6 text-gray-900">Cancel</button>
                        <button type="submit" className="rounded-md bg-indigo-600 px-3 py-2 text-sm font-semibold text-white shadow-sm hover:bg-indigo-500 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600">
                            {editingTask ? 'Update' : 'Save'}
                        </button>
                    </div>
                </form>
            )}

            <div className="mt-8 flow-root">
                <div className="-mx-4 -my-2 overflow-x-auto sm:-mx-6 lg:-mx-8">
                    <div className="inline-block min-w-full py-2 align-middle sm:px-6 lg:px-8">
                        <table className="min-w-full divide-y divide-gray-300">
                            <thead>
                                <tr>
                                    <th scope="col" className="py-3.5 pl-4 pr-3 text-left text-sm font-semibold text-gray-900 sm:pl-0">ID</th>
                                    <th scope="col" className="px-3 py-3.5 text-left text-sm font-semibold text-gray-900">Name</th>
                                    <th scope="col" className="px-3 py-3.5 text-left text-sm font-semibold text-gray-900">Project</th>
                                    <th scope="col" className="px-3 py-3.5 text-left text-sm font-semibold text-gray-900">Start Date</th>
                                    <th scope="col" className="px-3 py-3.5 text-left text-sm font-semibold text-gray-900">End Date</th>
                                    <th scope="col" className="px-3 py-3.5 text-left text-sm font-semibold text-gray-900">Status</th>
                                    <th scope="col" className="px-3 py-3.5 text-left text-sm font-semibold text-gray-900">Assignees</th>
                                    <th scope="col" className="relative py-3.5 pl-3 pr-4 sm:pr-0"><span className="sr-only">Actions</span></th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-200">
                                {tasks?.map((task) => (
                                    <tr key={task.id}>
                                        <td className="whitespace-nowrap py-4 pl-4 pr-3 text-sm font-medium text-gray-900 sm:pl-0">{task.id}</td>
                                        <td className="whitespace-nowrap px-3 py-4 text-sm text-gray-500">
                                            <button
                                                type="button"
                                                onClick={() => navigate(`/time-entries?task_id=${task.id}`)}
                                                className="text-indigo-600 hover:text-indigo-900 cursor-pointer"
                                            >
                                                {task.name}
                                            </button>
                                        </td>
                                        <td className="whitespace-nowrap px-3 py-4 text-sm text-gray-500">{task.project?.name || '-'}</td>
                                        <td className="whitespace-nowrap px-3 py-4 text-sm text-gray-500">
                                            {task.start_date ? format(new Date(task.start_date), 'yyyy-MM-dd') : '-'}
                                        </td>
                                        <td className="whitespace-nowrap px-3 py-4 text-sm text-gray-500">
                                            {task.end_date ? format(new Date(task.end_date), 'yyyy-MM-dd') : '-'}
                                        </td>
                                        <td className="whitespace-nowrap px-3 py-4 text-sm text-gray-500">
                                            <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${task.status === 'Planed' ? 'bg-yellow-100 text-yellow-800' :
                                                task.status === 'Doing' ? 'bg-blue-100 text-blue-800' :
                                                    task.status === 'Finish' ? 'bg-green-100 text-green-800' :
                                                        'bg-gray-100 text-gray-800'
                                                }`}>
                                                {task.status || 'Planed'}
                                            </span>
                                        </td>
                                        <td className="px-3 py-4 text-sm text-gray-500">
                                            {task.assignees && task.assignees.length > 0 ? (
                                                <div className="flex flex-wrap gap-1">
                                                    {task.assignees.map((assignee, idx) => (
                                                        <span key={assignee.id} className="inline-flex items-center rounded-md bg-blue-50 px-2 py-1 text-xs font-medium text-blue-700 ring-1 ring-inset ring-blue-700/10">
                                                            {assignee.email}
                                                        </span>
                                                    ))}
                                                </div>
                                            ) : (
                                                <span className="text-gray-400">-</span>
                                            )}
                                        </td>
                                        <td className="relative whitespace-nowrap py-4 pl-3 pr-4 text-right text-sm font-medium sm:pr-0">
                                            <button
                                                type="button"
                                                onClick={() => handleEdit(task)}
                                                className="text-indigo-600 hover:text-indigo-900 mr-4"
                                                title="Edit"
                                            >
                                                <PencilIcon className="h-5 w-5" />
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() => handleDelete(task)}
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
        </div>
    );
}
