import React, { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { useNavigate, useParams } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { getUser, createUser, updateUser } from '../lib/api.js';

export default function UserForm() {
    const { id } = useParams();
    const navigate = useNavigate();
    const queryClient = useQueryClient();
    const isEditMode = !!id;

    const { register, handleSubmit, reset, formState: { errors } } = useForm();

    const { data: user, isLoading: isLoadingUser } = useQuery({
        queryKey: ['user', id],
        queryFn: () => getUser(id),
        enabled: isEditMode,
    });

    useEffect(() => {
        if (user) {
            reset(user);
        }
    }, [user, reset]);

    const mutation = useMutation({
        mutationFn: (data) => {
            if (isEditMode) {
                return updateUser(id, data);
            } else {
                return createUser(data);
            }
        },
        onSuccess: () => {
            queryClient.invalidateQueries(['users']);
            navigate('/users');
        },
        onError: (error) => {
            alert("Failed to save user: " + (error.response?.data?.detail || error.message));
        }
    });

    const onSubmit = (data) => {
        mutation.mutate(data);
    };

    if (isEditMode && isLoadingUser) return <div className="p-4">Loading user...</div>;

    return (
        <div className="max-w-md mx-auto mt-8">
            <h1 className="text-2xl font-bold mb-6">{isEditMode ? 'Edit User' : 'Add User'}</h1>
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
                <div>
                    <label className="block text-sm font-medium text-gray-900">Email</label>
                    <input
                        type="email"
                        {...register('email', { required: 'Email is required' })}
                        className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm p-2 border"
                    />
                    {errors.email && <p className="text-red-500 text-xs mt-1">{errors.email.message}</p>}
                </div>

                <div>
                    <label className="block text-sm font-medium text-gray-900">Full Name</label>
                    <input
                        type="text"
                        {...register('full_name')}
                        className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm p-2 border"
                    />
                </div>

                <div>
                    <label className="block text-sm font-medium text-gray-900">Story Rate</label>
                    <input
                        type="number"
                        step="0.1"
                        min="0.1"
                        max="1.9"
                        {...register('story_rate', {
                            required: 'Story Rate is required',
                            min: { value: 0.1, message: 'Story Rate must be at least 0.1' },
                            max: { value: 1.9, message: 'Story Rate must be at most 1.9' },
                            valueAsNumber: true
                        })}
                        defaultValue={1.0}
                        className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm p-2 border text-right"
                    />
                    {errors.story_rate && <p className="text-red-500 text-xs mt-1">{errors.story_rate.message}</p>}
                </div>

                <div>
                    <label className="block text-sm font-medium text-gray-900">Password</label>
                    <input
                        type="password"
                        {...register('password', { required: !isEditMode && 'Password is required' })}
                        className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm p-2 border"
                    />
                    {isEditMode && <p className="text-xs text-gray-500 mt-1">Leave blank to keep current password</p>}
                    {errors.password && <p className="text-red-500 text-xs mt-1">{errors.password.message}</p>}
                </div>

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

                <div className="flex items-center">
                    <input
                        id="is_superuser"
                        type="checkbox"
                        {...register('is_superuser')}
                        className="h-4 w-4 text-indigo-600 focus:ring-indigo-500 border-gray-300 rounded"
                    />
                    <label htmlFor="is_superuser" className="ml-2 block text-sm text-gray-900">
                        Superuser
                    </label>
                </div>

                <div className="flex justify-end space-x-2">
                    <button
                        type="button"
                        onClick={() => navigate('/users')}
                        className="bg-gray-200 text-gray-900 px-4 py-2 rounded-md hover:bg-gray-300"
                    >
                        Cancel
                    </button>
                    <button
                        type="submit"
                        disabled={mutation.isPending}
                        className="bg-indigo-600 text-white px-4 py-2 rounded-md hover:bg-indigo-700 disabled:opacity-50"
                    >
                        {mutation.isPending ? 'Saving...' : 'Save'}
                    </button>
                </div>
            </form>
        </div>
    );
}
