import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import api from '../lib/api.js';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import DatePicker from 'react-datepicker';
import 'react-datepicker/dist/react-datepicker.css';
import { PencilIcon, TrashIcon } from '@heroicons/react/24/outline';

export default function Projects() {
    const queryClient = useQueryClient();
    const { register, handleSubmit, reset, setValue, watch } = useForm();
    const [isOpen, setIsOpen] = useState(false);
    const [editingProject, setEditingProject] = useState(null);
    const [startDate, setStartDate] = useState(null);
    const [endDate, setEndDate] = useState(null);
    const [showActiveOnly, setShowActiveOnly] = useState(true);

    const { data: projects, isLoading } = useQuery({
        queryKey: ['projects'],
        queryFn: async () => {
            const res = await api.get('/projects/');
            return res.data;
        }
    });

    const mutation = useMutation({
        mutationFn: (newProject) => api.post('/projects/', newProject),
        onSuccess: () => {
            queryClient.invalidateQueries(['projects']);
            setIsOpen(false);
            setEditingProject(null);
            reset();
            setStartDate(null);
            setEndDate(null);
        },
    });

    const updateMutation = useMutation({
        mutationFn: ({ id, data }) => api.put(`/projects/${id}`, data),
        onSuccess: () => {
            queryClient.invalidateQueries(['projects']);
            setIsOpen(false);
            setEditingProject(null);
            reset();
            setStartDate(null);
            setEndDate(null);
        },
    });

    const onSubmit = (data) => {
        const projectData = {
            ...data,
            start_date: startDate ? startDate.toISOString().split('T')[0] : null,
            end_date: endDate ? endDate.toISOString().split('T')[0] : null,
        };
        
        if (editingProject) {
            updateMutation.mutate({
                id: editingProject.id,
                data: projectData
            });
        } else {
            mutation.mutate(projectData);
        }
    };

    const handleEdit = (project) => {
        setEditingProject(project);
        setValue('name', project.name);
        setValue('description', project.description || '');
        setValue('bm_no', project.bm_no || '');
        setValue('group', project.group || '');
        setValue('is_active', project.is_active !== undefined ? project.is_active : true);
        setStartDate(project.start_date ? new Date(project.start_date) : null);
        setEndDate(project.end_date ? new Date(project.end_date) : null);
        setIsOpen(true);
    };

    const handleCancel = () => {
        setIsOpen(false);
        setEditingProject(null);
        reset();
        setStartDate(null);
        setEndDate(null);
    };


    if (isLoading) return <div>Loading...</div>;

    const filteredProjects = showActiveOnly 
        ? projects?.filter(project => project.is_active)
        : projects;

    return (
        <div>
            <div className="sm:flex sm:items-center">
                <div className="sm:flex-auto">
                    <h1 className="text-base font-semibold leading-6">Projects</h1>
                    <p className="mt-2 text-sm text-gray-900">A list of all projects.</p>
                </div>
                <div className="mt-4 sm:ml-16 sm:mt-0 sm:flex-none flex items-center gap-4">
                    <label className="flex items-center gap-2 text-sm text-gray-900">
                        <input
                            type="checkbox"
                            checked={showActiveOnly}
                            onChange={(e) => setShowActiveOnly(e.target.checked)}
                            className="h-4 w-4 rounded border-gray-300 text-indigo-600 focus:ring-indigo-600"
                        />
                        <span>Active only</span>
                    </label>
                    <button
                        type="button"
                        onClick={() => {
                            setEditingProject(null);
                            reset();
                            setStartDate(null);
                            setEndDate(null);
                            setIsOpen(!isOpen);
                        }}
                        className="block w-full sm:w-auto rounded-md bg-indigo-600 px-4 py-3 sm:px-3 sm:py-2 text-center text-base sm:text-sm font-semibold text-white shadow-sm hover:bg-indigo-500 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600"
                    >
                        Add Project
                    </button>
                </div>
            </div>

            {isOpen && (
                <form onSubmit={handleSubmit(onSubmit)} className="mt-4 bg-gray-50 p-4 rounded-md shadow">
                    <h2 className="text-lg font-semibold mb-4">
                        {editingProject ? 'Edit Project' : 'Add New Project'}
                    </h2>
                    <div className="grid grid-cols-1 gap-x-6 gap-y-8 sm:grid-cols-6">
                        <div className="sm:col-span-3">
                            <label htmlFor="name" className="block text-sm font-medium leading-6">Project Name</label>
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
                            <label htmlFor="bm_no" className="block text-sm font-medium leading-6">BM No</label>
                            <div className="mt-2">
                                <input type="text" {...register("bm_no")} className="block w-full rounded-md border-0 py-1.5 text-gray-900 shadow-sm ring-1 ring-inset ring-gray-300 placeholder:text-gray-400 focus:ring-2 focus:ring-inset focus:ring-indigo-600 sm:text-sm sm:leading-6" />
                            </div>
                        </div>
                        <div className="sm:col-span-3">
                            <label htmlFor="group" className="block text-sm font-medium leading-6">Group</label>
                            <div className="mt-2">
                                <select {...register("group")} className="block w-full rounded-md border-0 py-1.5 text-gray-900 shadow-sm ring-1 ring-inset ring-gray-300 focus:ring-2 focus:ring-inset focus:ring-indigo-600 sm:max-w-xs sm:text-sm sm:leading-6">
                                    <option value="">Select a group</option>
                                    <option value="BigData">BigData</option>
                                    <option value="Cloud">Cloud</option>
                                    <option value="Else">Else</option>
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
                                        setValue('start_date', date ? date.toISOString().split('T')[0] : '');
                                    }}
                                    dateFormat="yyyy-MM-dd"
                                    className="block w-full rounded-md border-0 py-1.5 text-gray-900 shadow-sm ring-1 ring-inset ring-gray-300 placeholder:text-gray-400 focus:ring-2 focus:ring-inset focus:ring-indigo-600 sm:text-sm sm:leading-6"
                                    placeholderText="Select start date"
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
                                        setValue('end_date', date ? date.toISOString().split('T')[0] : '');
                                    }}
                                    dateFormat="yyyy-MM-dd"
                                    className="block w-full rounded-md border-0 py-1.5 text-gray-900 shadow-sm ring-1 ring-inset ring-gray-300 placeholder:text-gray-400 focus:ring-2 focus:ring-inset focus:ring-indigo-600 sm:text-sm sm:leading-6"
                                    placeholderText="Select end date"
                                    minDate={startDate}
                                />
                            </div>
                        </div>
                        {editingProject && (
                            <div className="sm:col-span-6">
                                <div className="flex items-center">
                                    <input
                                        id="is_active"
                                        type="checkbox"
                                        {...register('is_active')}
                                        className="h-4 w-4 text-indigo-600 focus:ring-indigo-500 border-gray-300 rounded"
                                    />
                                    <label htmlFor="is_active" className="ml-2 block text-sm text-gray-900">
                                        Active
                                    </label>
                                </div>
                            </div>
                        )}
                    </div>
                    <div className="mt-6 flex items-center justify-end gap-x-6">
                        <button type="button" onClick={handleCancel} className="text-sm font-semibold leading-6 text-gray-900">Cancel</button>
                        <button type="submit" className="rounded-md bg-indigo-600 px-3 py-2 text-sm font-semibold text-white shadow-sm hover:bg-indigo-500 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600">
                            {editingProject ? 'Update' : 'Save'}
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
                                    <th scope="col" className="px-3 py-3.5 text-left text-sm font-semibold text-gray-900">Description</th>
                                    <th scope="col" className="px-3 py-3.5 text-left text-sm font-semibold text-gray-900">BM No</th>
                                    <th scope="col" className="px-3 py-3.5 text-left text-sm font-semibold text-gray-900">Group</th>
                                    <th scope="col" className="px-3 py-3.5 text-left text-sm font-semibold text-gray-900">Start Date</th>
                                    <th scope="col" className="px-3 py-3.5 text-left text-sm font-semibold text-gray-900">End Date</th>
                                    <th scope="col" className="px-3 py-3.5 text-left text-sm font-semibold text-gray-900">Status</th>
                                    <th scope="col" className="px-3 py-3.5 text-left text-sm font-semibold text-gray-900">Actions</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-200">
                                {filteredProjects?.map((project) => (
                                    <tr key={project.id}>
                                        <td className="whitespace-nowrap py-4 pl-4 pr-3 text-sm font-medium text-gray-900 sm:pl-0">{project.id}</td>
                                        <td className="whitespace-nowrap px-3 py-4 text-sm text-gray-500">
                                            <Link 
                                                to={`/tasks?project_id=${project.id}`}
                                                className="text-indigo-600 hover:text-indigo-900 font-medium"
                                            >
                                                {project.name}
                                            </Link>
                                        </td>
                                        <td className="whitespace-nowrap px-3 py-4 text-sm text-gray-500">{project.description || '-'}</td>
                                        <td className="whitespace-nowrap px-3 py-4 text-sm text-gray-500">{project.bm_no || '-'}</td>
                                        <td className="whitespace-nowrap px-3 py-4 text-sm text-gray-500">{project.group || '-'}</td>
                                        <td className="whitespace-nowrap px-3 py-4 text-sm text-gray-500">{project.start_date || '-'}</td>
                                        <td className="whitespace-nowrap px-3 py-4 text-sm text-gray-500">{project.end_date || '-'}</td>
                                        <td className="whitespace-nowrap px-3 py-4 text-sm text-gray-500">
                                            <span
                                                className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${
                                                    project.is_active
                                                        ? 'bg-green-100 text-green-800'
                                                        : 'bg-gray-100 text-gray-800'
                                                }`}
                                            >
                                                {project.is_active ? 'Active' : 'Inactive'}
                                            </span>
                                        </td>
                                        <td className="relative whitespace-nowrap py-4 pl-3 pr-4 text-right text-sm font-medium sm:pr-0">
                                            <button
                                                type="button"
                                                onClick={() => handleEdit(project)}
                                                className="text-indigo-600 hover:text-indigo-900"
                                                title="Edit"
                                            >
                                                <PencilIcon className="h-5 w-5" />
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
