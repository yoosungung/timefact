import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import api from '../lib/api.js';
import { useAuth } from '../context/AuthContext';
import DatePicker from 'react-datepicker';
import 'react-datepicker/dist/react-datepicker.css';
import { format, startOfWeek, addWeeks, subWeeks } from 'date-fns';

export default function Dashboard() {
    const { user } = useAuth();
    const queryClient = useQueryClient();
    const [selectedDate, setSelectedDate] = useState(new Date());
    const [isLogTimeOpen, setIsLogTimeOpen] = useState(false);
    const [selectedTaskId, setSelectedTaskId] = useState(null);
    const [selectedTaskName, setSelectedTaskName] = useState('');
    const [dateTime, setDateTime] = useState(new Date());
    const { register, handleSubmit, reset, setValue } = useForm({
        defaultValues: {
            date: format(new Date(), "yyyy-MM-dd'T'HH:mm")
        }
    });

    // 선택한 날짜가 포함된 주의 시작일 계산
    const weekStart = startOfWeek(selectedDate, { weekStartsOn: 1 }); // 월요일 시작
    const weekStartStr = format(weekStart, 'yyyy-MM-dd');

    const { data: dashboardData, isLoading } = useQuery({
        queryKey: ['dashboard', 'weekly', weekStartStr, format(selectedDate, 'yyyy-MM-dd')],
        queryFn: async () => {
            const res = await api.get('/dashboard/weekly', {
                params: { 
                    week_start: weekStartStr,
                    selected_date: format(selectedDate, 'yyyy-MM-dd')
                }
            });
            return res.data;
        }
    });

    const mutation = useMutation({
        mutationFn: (newEntry) => api.post('/time-entries/', newEntry),
        onSuccess: () => {
            queryClient.invalidateQueries(['dashboard']);
            queryClient.invalidateQueries(['time-entries']);
            setIsLogTimeOpen(false);
            reset();
            setSelectedTaskId(null);
            setSelectedTaskName('');
            setDateTime(new Date());
        },
    });

    const finishTaskMutation = useMutation({
        mutationFn: ({ taskId }) => api.put(`/tasks/${taskId}`, { status: 'Finish' }),
        onSuccess: () => {
            queryClient.invalidateQueries(['dashboard']);
            queryClient.invalidateQueries(['tasks']);
        },
    });

    const doItTaskMutation = useMutation({
        mutationFn: ({ taskId }) => api.put(`/tasks/${taskId}`, { status: 'Doing' }),
        onSuccess: () => {
            queryClient.invalidateQueries(['dashboard']);
            queryClient.invalidateQueries(['tasks']);
        },
    });

    const handleFinishTask = (taskId) => {
        if (window.confirm('이 작업을 완료로 표시하시겠습니까?')) {
            finishTaskMutation.mutate({ taskId });
        }
    };

    const handleDoItTask = (taskId) => {
        if (window.confirm('이 작업을 진행 중으로 표시하시겠습니까?')) {
            doItTaskMutation.mutate({ taskId });
        }
    };

    const handlePreviousWeek = () => {
        setSelectedDate(subWeeks(selectedDate, 1));
    };

    const handleNextWeek = () => {
        setSelectedDate(addWeeks(selectedDate, 1));
    };

    const handleToday = () => {
        setSelectedDate(new Date());
    };

    const handleLogTime = (taskId, taskName) => {
        setSelectedTaskId(taskId);
        setSelectedTaskName(taskName);
        const now = new Date();
        setDateTime(now);
        setValue("task_id", taskId);
        setValue("date", format(now, "yyyy-MM-dd'T'HH:mm"));
        setValue("minutes", "");
        setValue("description", "");
        setIsLogTimeOpen(true);
    };

    const handleLogTimeSubmit = (data) => {
        // Convert minutes to hours for API
        const hours = data.minutes ? parseFloat(data.minutes) / 60 : 0;
        const apiData = { ...data, hours };
        delete apiData.minutes;
        mutation.mutate(apiData);
    };

    const handleLogTimeCancel = () => {
        setIsLogTimeOpen(false);
        reset();
        setSelectedTaskId(null);
        setSelectedTaskName('');
        setDateTime(new Date());
    };

    // 프로젝트 정보 가져오기
    const { data: projects } = useQuery({
        queryKey: ['projects'],
        queryFn: async () => {
            const res = await api.get('/projects/');
            return res.data;
        },
    });

    // 모든 active 프로젝트의 모든 task 가져오기
    const { data: allTasks } = useQuery({
        queryKey: ['all-tasks-for-download'],
        queryFn: async () => {
            const activeProjects = projects?.filter(p => p.is_active) || [];
            const allTasksData = [];

            for (const project of activeProjects) {
                try {
                    const res = await api.get('/tasks/', { params: { project_id: project.id } });
                    const tasks = res.data || [];
                    tasks.forEach(task => {
                        allTasksData.push({
                            ...task,
                            project_id: project.id,
                            project_name: project.name,
                            project_bm_no: project.bm_no || '',
                            project_description: project.description || '',
                            project_start_date: project.start_date || '',
                            project_end_date: project.end_date || ''
                        });
                    });
                } catch (error) {
                    console.error(`Failed to fetch tasks for project ${project.id}:`, error);
                }
            }

            return allTasksData;
        },
        enabled: !!projects && projects.length > 0,
    });

    // 모든 time entries 가져오기 (task별 합계 계산용)
    const { data: allTimeEntries } = useQuery({
        queryKey: ['all-time-entries-for-download'],
        queryFn: async () => {
            try {
                const res = await api.get('/time-entries/', { params: { limit: 10000 } });
                return res.data || [];
            } catch (error) {
                console.error('Failed to fetch time entries:', error);
                return [];
            }
        },
    });

    // 사용자 정보 가져오기
    const isSuperuser = user?.is_superuser;
    const { data: allUsers } = useQuery({
        queryKey: ['all-users-for-download'],
        queryFn: async () => {
            try {
                const res = await api.get('/users/');
                return res.data || [];
            } catch (error) {
                console.error('Failed to fetch users:', error);
                return [];
            }
        },
        enabled: !!isSuperuser,
    });

    const handleDownload = async () => {
        if (!allTasks || allTasks.length === 0) {
            alert('다운로드할 데이터가 없습니다.');
            return;
        }

        const weekStart = startOfWeek(selectedDate, { weekStartsOn: 1 });
        const weekEnd = new Date(weekStart);
        weekEnd.setDate(weekEnd.getDate() + 6);

        const filterTaskByDateRange = (task) => {
            if (task.status === 'Doing') return true;
            if (task.status === 'Planed') {
                return task.start_date && new Date(task.start_date) <= weekEnd;
            }
            if (task.status === 'Finish') {
                const startDate = task.start_date ? new Date(task.start_date) : null;
                const endDate = task.end_date ? new Date(task.end_date) : null;
                if (!startDate) return false;
                if (startDate > weekEnd) return false;
                if (!endDate) return startDate <= weekEnd;
                return endDate >= weekStart;
            }
            return false;
        };

        const filterTimeEntryByDateRange = (entry) => {
            const entryDate = new Date(entry.date);
            return entryDate >= weekStart && entryDate <= weekEnd;
        };

        const userMap = {};
        if (allUsers) {
            allUsers.forEach(u => {
                userMap[u.id] = {
                    name: u.full_name || u.email || '',
                    email: u.email || ''
                };
            });
        } else if (user) {
            userMap[user.id] = {
                name: user.full_name || user.email || '',
                email: user.email || ''
            };
        }

        const weekStartFormatted = format(weekStart, 'yyyy-MM-dd');
        const weekEndFormatted = format(weekEnd, 'yyyy-MM-dd');
        
        let csvContent = `조회기간: ${weekStartFormatted} ~ ${weekEndFormatted}\n`;
        csvContent += '업무구분,상태,수행업무,시작일,종료일\n';

        const tasksByUser = {};
        const filteredTasks = allTasks.filter(filterTaskByDateRange);

        if (isSuperuser) {
            filteredTasks.forEach(task => {
                if (task.assignees && task.assignees.length > 0) {
                    task.assignees.forEach(assignee => {
                        if (!tasksByUser[assignee.id]) {
                            tasksByUser[assignee.id] = [];
                        }
                        tasksByUser[assignee.id].push(task);
                    });
                } else {
                    if (!tasksByUser[0]) {
                        tasksByUser[0] = [];
                    }
                    tasksByUser[0].push(task);
                }
            });
        } else {
            const userIdNum = user?.id;
            const userFilteredTasks = filteredTasks.filter(task =>
                task.assignees && task.assignees.some(a => a.id === userIdNum)
            );
            if (userIdNum && userFilteredTasks.length > 0) {
                tasksByUser[userIdNum] = userFilteredTasks;
            }
        }

        Object.keys(tasksByUser).forEach(userId => {
            const userIdNum = parseInt(userId);
            const userInfo = userIdNum > 0 ? userMap[userIdNum] : { name: 'Unassigned', email: '' };
            const userName = userInfo?.name || 'Unknown';

            csvContent += '\n';
            csvContent += `,,"${userName}",,\n`;

            const userTasks = tasksByUser[userId];
            const tasksByProject = {};

            userTasks.forEach(task => {
                const projectId = task.project_id;
                if (!tasksByProject[projectId]) {
                    tasksByProject[projectId] = {
                        project_name: task.project_name,
                        project_start_date: task.project_start_date,
                        project_end_date: task.project_end_date,
                        project_status: projects?.find(p => p.id === projectId)?.is_active ? 'Active' : 'Inactive',
                        tasks: []
                    };
                }
                tasksByProject[projectId].tasks.push(task);
            });

            Object.values(tasksByProject).forEach(project => {
                const projectStartDate = project.project_start_date ? format(new Date(project.project_start_date), 'yyyy-MM-dd') : '';
                const projectEndDate = project.project_end_date ? format(new Date(project.project_end_date), 'yyyy-MM-dd') : '';
                const projectStatusKorean = project.project_status === 'Active' ? '진행중' : '';
                csvContent += '\n';
                csvContent += `,${projectStatusKorean},"${project.project_name}",${projectStartDate},${projectEndDate}\n`;

                project.tasks.forEach(task => {
                    const taskStartDate = task.start_date ? format(new Date(task.start_date), 'yyyy-MM-dd') : '';
                    const taskEndDate = task.end_date ? format(new Date(task.end_date), 'yyyy-MM-dd') : '';
                    const taskStatus = task.status || 'Planed';
                    let taskStatusKorean;
                    if (taskStatus === 'Doing') {
                        const isDelayed = task.end_date && new Date(task.end_date) < weekStart;
                        taskStatusKorean = isDelayed ? '지연' : '진행중';
                    } else if (taskStatus === 'Planed') {
                        taskStatusKorean = '예정';
                    } else if (taskStatus === 'Finish') {
                        taskStatusKorean = '완료';
                    } else {
                        taskStatusKorean = taskStatus;
                    }
                    csvContent += `,${taskStatusKorean}," > ${task.name}",${taskStartDate},${taskEndDate}\n`;

                    const userTimeEntries = allTimeEntries?.filter(entry => 
                        entry.user_id === userIdNum && 
                        entry.task_id === task.id &&
                        filterTimeEntryByDateRange(entry)
                    ) || [];

                    userTimeEntries.forEach(entry => {
                        const description = entry.description || '';
                        csvContent += `,," - ${description}",,\n`;
                    });
                });
            });
        });

        // CSV 파일 다운로드
        const blob = new Blob(['\uFEFF' + csvContent], { type: 'text/csv;charset=utf-8;' });
        const link = document.createElement('a');
        const url = URL.createObjectURL(blob);
        link.setAttribute('href', url);
        const today = format(new Date(), 'yyyy-MM-dd');
        link.setAttribute('download', `dashboard_all_${today}.csv`);
        link.style.visibility = 'hidden';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    };

    if (isLoading) return <div>Loading...</div>;

    return (
        <div>
            <div className="sm:flex sm:items-center mb-6">
                <div className="sm:flex-auto">
                    <h1 className="text-base font-semibold leading-6">Dashboard</h1>
                    <p className="mt-2 text-sm text-gray-900">
                        {isSuperuser ? 'User별 주별 작업 현황' : 'Project별 주별 작업 현황'}
                    </p>
                </div>
                <div className="mt-4 sm:ml-16 sm:mt-0 sm:flex-none flex items-center gap-4">
                    <button
                        type="button"
                        onClick={handlePreviousWeek}
                        className="rounded-md bg-white px-3 py-2 text-sm font-semibold text-gray-900 shadow-sm ring-1 ring-inset ring-gray-300 hover:bg-gray-50"
                    >
                        ← 이전 주
                    </button>
                    <div className="flex items-center gap-2">
                        <DatePicker
                            selected={selectedDate}
                            onChange={(date) => setSelectedDate(date)}
                            dateFormat="yyyy-MM-dd"
                            className="block rounded-md border-0 py-1.5 pl-3 pr-10 text-gray-900 shadow-sm ring-1 ring-inset ring-gray-300 focus:ring-2 focus:ring-inset focus:ring-indigo-600 sm:text-sm sm:leading-6"
                            placeholderText="주 선택"
                        />
                        <button
                            type="button"
                            onClick={handleToday}
                            className="rounded-md bg-indigo-600 px-3 py-2 text-sm font-semibold text-white shadow-sm hover:bg-indigo-500"
                        >
                            오늘
                        </button>
                    </div>
                    <button
                        type="button"
                        onClick={handleNextWeek}
                        className="rounded-md bg-white px-3 py-2 text-sm font-semibold text-gray-900 shadow-sm ring-1 ring-inset ring-gray-300 hover:bg-gray-50"
                    >
                        다음 주 →
                    </button>
                    <button
                        type="button"
                        onClick={handleDownload}
                        disabled={!allTasks || allTasks.length === 0}
                        className="rounded-md bg-green-600 px-3 py-2 text-sm font-semibold text-white shadow-sm hover:bg-green-500 disabled:bg-gray-400 disabled:cursor-not-allowed"
                    >
                        Download
                    </button>
                </div>
            </div>

            {dashboardData && (
                <div className="mb-4 text-sm text-gray-600">
                    <span className="font-medium">조회 기간:</span> {format(new Date(dashboardData.week_start), 'yyyy-MM-dd')} ~ {format(new Date(dashboardData.week_end), 'yyyy-MM-dd')}
                </div>
            )}

            {isLogTimeOpen && (
                <form onSubmit={handleSubmit(handleLogTimeSubmit)} className="mb-4 bg-gray-50 p-4 rounded-md shadow">
                    <h2 className="text-lg font-semibold mb-4">Log Time</h2>
                    <div className="grid grid-cols-1 gap-x-6 gap-y-8 sm:grid-cols-6">
                        <div className="sm:col-span-3">
                            <label htmlFor="task_id" className="block text-sm font-medium leading-6">Task</label>
                            <div className="mt-2">
                                <input
                                    type="text"
                                    value={selectedTaskName || ''}
                                    disabled
                                    className="block w-full rounded-md border-0 py-1.5 text-gray-900 shadow-sm ring-1 ring-inset ring-gray-300 bg-gray-100 sm:max-w-xs sm:text-sm sm:leading-6"
                                />
                                <input type="hidden" {...register("task_id", { required: true })} value={selectedTaskId || ''} />
                            </div>
                        </div>
                        <div className="sm:col-span-3">
                            <label htmlFor="date" className="block text-sm font-medium leading-6">Date & Time</label>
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
                                <input type="hidden" {...register("date", { required: true })} />
                            </div>
                        </div>
                        <div className="sm:col-span-3">
                            <label htmlFor="minutes" className="block text-sm font-medium leading-6">Minutes</label>
                            <div className="mt-2">
                                <input type="number" step="1" {...register("minutes", { required: true })} className="block w-full rounded-md border-0 py-1.5 text-gray-900 shadow-sm ring-1 ring-inset ring-gray-300 placeholder:text-gray-400 focus:ring-2 focus:ring-inset focus:ring-indigo-600 sm:text-sm sm:leading-6 text-right" />
                            </div>
                        </div>
                        <div className="sm:col-span-3">
                            <label htmlFor="description" className="block text-sm font-medium leading-6">Description</label>
                            <div className="mt-2">
                                <input type="text" {...register("description")} className="block w-full rounded-md border-0 py-1.5 text-gray-900 shadow-sm ring-1 ring-inset ring-gray-300 placeholder:text-gray-400 focus:ring-2 focus:ring-inset focus:ring-indigo-600 sm:text-sm sm:leading-6" />
                            </div>
                        </div>
                    </div>
                    <div className="mt-6 flex items-center justify-end gap-x-6">
                        <button type="button" onClick={handleLogTimeCancel} className="text-sm font-semibold leading-6">Cancel</button>
                        <button type="submit" className="rounded-md bg-indigo-600 px-3 py-2 text-sm font-semibold text-white shadow-sm hover:bg-indigo-500 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600">
                            Save
                        </button>
                    </div>
                </form>
            )}

            {isSuperuser ? (
                <SuperuserView data={dashboardData?.user_data || []} user={user} onLogTime={handleLogTime} onFinish={handleFinishTask} onDoIt={handleDoItTask} weekStart={weekStartStr} />
            ) : (
                <RegularUserView 
                    data={dashboardData?.data || []} 
                    dailyLoggedHours={dashboardData?.daily_logged_hours || 0} 
                    totalLoggedHours={dashboardData?.total_logged_hours || 0}
                    totalEstimatedHours={dashboardData?.total_estimated_hours || 0}
                    storyRate={dashboardData?.story_rate || 1.0}
                    ratio40h={dashboardData?.ratio_40h || 0}
                    ratioStoryRate={dashboardData?.ratio_story_rate || 0}
                    user={user}
                    onLogTime={handleLogTime} 
                    onFinish={handleFinishTask} 
                    onDoIt={handleDoItTask} 
                    weekStart={weekStartStr} 
                />
            )}
        </div>
    );
}

// 일반 User 뷰
function RegularUserView({ data, dailyLoggedHours, totalLoggedHours, totalEstimatedHours, storyRate, ratio40h, ratioStoryRate, user, onLogTime, onFinish, onDoIt, weekStart }) {
    if (!data || data.length === 0) {
        return (
            <div className="text-center py-12 text-gray-500">
                해당 주에 작업 데이터가 없습니다.
            </div>
        );
    }

    return (
        <div className="space-y-6">
            <div className="bg-white shadow rounded-lg">
                <div className="px-6 py-4 border-b border-gray-200 bg-gray-50">
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
                        <div>
                            <h2 className="text-lg font-semibold">
                                {user?.full_name || user?.email}
                            </h2>
                            <p className="text-sm text-gray-500">Story Rate: {storyRate}</p>
                        </div>
                        <div>
                            <p className="text-sm text-gray-500">Est. Time 합계</p>
                            <p className="text-lg font-semibold">{totalEstimatedHours.toFixed(2)}h</p>
                        </div>
                        <div>
                            <p className="text-sm text-gray-500">일시간합계 / 주시간합계</p>
                            <p className="text-lg font-semibold">
                                {dailyLoggedHours.toFixed(2)}h / {totalLoggedHours.toFixed(2)}h
                            </p>
                        </div>
                        <div>
                            <p className="text-sm text-gray-500">40h 기준 비율</p>
                            <p className="text-lg font-semibold">
                                <span className={ratio40h >= 100 ? 'text-red-600' : ratio40h >= 80 ? 'text-yellow-600' : 'text-green-600'}>
                                    {ratio40h.toFixed(2)}%
                                </span>
                            </p>
                        </div>
                        <div>
                            <p className="text-sm text-gray-500">Story Rate 기준 비율</p>
                            <p className="text-lg font-semibold">
                                <span className={ratioStoryRate >= 100 ? 'text-red-600' : ratioStoryRate >= 80 ? 'text-yellow-600' : 'text-green-600'}>
                                    {ratioStoryRate.toFixed(2)}%
                                </span>
                            </p>
                        </div>
                    </div>
                </div>
            </div>
            {data.map((project) => (
                <div key={project.project_id} className="bg-white shadow rounded-lg">
                    <div className="px-6 py-4 border-b border-gray-200">
                        <h2 className="text-lg font-semibold">{project.project_name}</h2>
                    </div>
                    <div className="px-6 py-4">
                        <table className="min-w-full divide-y divide-gray-300">
                            <thead>
                                <tr>
                                    <th scope="col" className="py-3.5 pl-4 pr-3 text-left text-sm font-semibold sm:pl-0 w-3/12">Task Name</th>
                                    <th scope="col" className="px-3 py-3.5 text-left text-sm font-semibold w-1/12">Status</th>
                                    <th scope="col" className="px-3 py-3.5 text-left text-sm font-semibold w-1/12">Est. Time</th>
                                    <th scope="col" className="px-3 py-3.5 text-left text-sm font-semibold w-1/12">Log Time</th>
                                    <th scope="col" className="px-3 py-3.5 text-left text-sm font-semibold w-1/12">비율</th>
                                    <th scope="col" className="px-3 py-3.5 text-left text-sm font-semibold w-1/12">Start Date</th>
                                    <th scope="col" className="px-3 py-3.5 text-left text-sm font-semibold w-1/12">End Date</th>
                                    <th scope="col" className="px-3 py-3.5 text-left text-sm font-semibold w-2/12">Actions</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-200">
                                {project.tasks.map((task) => (
                                    <tr key={task.task_id}>
                                        <td className="whitespace-nowrap py-4 pl-4 pr-3 text-sm font-medium sm:pl-0 truncate max-w-0">
                                            <div className="truncate" title={task.task_name}>{task.task_name}</div>
                                        </td>
                                        <td className="whitespace-nowrap px-3 py-4 text-sm text-gray-500">
                                            <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${task.status === 'Planed' ? 'bg-yellow-100 text-yellow-800' :
                                                task.status === 'Doing' ? (task.end_date && task.end_date < weekStart ? 'bg-pink-100 text-pink-800' : 'bg-blue-100 text-blue-800') :
                                                    'bg-green-100 text-green-800'
                                                }`}>
                                                {task.status}
                                            </span>
                                        </td>
                                        <td className="whitespace-nowrap px-3 py-4 text-sm text-gray-500">{task.estimated_hours || '-'}h</td>
                                        <td className="whitespace-nowrap px-3 py-4 text-sm text-gray-500">{task.logged_hours.toFixed(2)}h</td>
                                        <td className="whitespace-nowrap px-3 py-4 text-sm text-gray-500">
                                            <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${task.ratio >= 100 ? 'bg-red-100 text-red-800' :
                                                task.ratio >= 80 ? 'bg-yellow-100 text-yellow-800' :
                                                    'bg-green-100 text-green-800'
                                                }`}>
                                                {task.ratio.toFixed(2)}%
                                            </span>
                                        </td>
                                        <td className="whitespace-nowrap px-3 py-4 text-sm text-gray-500">
                                            {task.start_date ? format(new Date(task.start_date), 'yyyy-MM-dd') : '-'}
                                        </td>
                                        <td className="whitespace-nowrap px-3 py-4 text-sm text-gray-500">
                                            {task.end_date ? format(new Date(task.end_date), 'yyyy-MM-dd') : '-'}
                                        </td>
                                        <td className="whitespace-nowrap px-3 py-4 text-sm text-gray-500">
                                            <div className="flex gap-2">
                                                {task.status === 'Finish' ? (
                                                    <button
                                                        type="button"
                                                        onClick={() => onDoIt(task.task_id)}
                                                        className="rounded-md bg-blue-600 px-2 py-1 text-xs font-semibold text-white shadow-sm hover:bg-blue-500"
                                                    >
                                                        DoIt
                                                    </button>
                                                ) : (
                                                    <>
                                                        <button
                                                            type="button"
                                                            onClick={() => onLogTime(task.task_id, task.task_name)}
                                                            className="rounded-md bg-indigo-600 px-2 py-1 text-xs font-semibold text-white shadow-sm hover:bg-indigo-500"
                                                        >
                                                            Log Time
                                                        </button>
                                                        <button
                                                            type="button"
                                                            onClick={() => onFinish(task.task_id)}
                                                            className="rounded-md bg-green-600 px-2 py-1 text-xs font-semibold text-white shadow-sm hover:bg-green-500"
                                                        >
                                                            Finish
                                                        </button>
                                                    </>
                                                )}
                                            </div>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            ))}
        </div>
    );
}

// Superuser 뷰
// Superuser 뷰
function SuperuserView({ data, user, onLogTime, onFinish, onDoIt, weekStart }) {
    if (!data || data.length === 0) {
        return (
            <div className="text-center py-12 text-gray-500">
                해당 주에 작업 데이터가 없습니다.
            </div>
        );
    }

    return (
        <div className="space-y-6">
            {data.map((userSummary) => (
                <div key={userSummary.user_id} className="bg-white shadow rounded-lg">
                    {/* User 요약 정보 */}
                    <div className="px-6 py-4 border-b border-gray-200 bg-gray-50">
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
                            <div>
                                <h2 className="text-lg font-semibold">
                                    {userSummary.user_full_name || userSummary.user_email}
                                </h2>
                                <p className="text-sm text-gray-500">Story Rate: {userSummary.story_rate}</p>
                            </div>
                            <div>
                                <p className="text-sm text-gray-500">Est. Time 합계</p>
                                <p className="text-lg font-semibold">{userSummary.total_estimated_hours.toFixed(2)}h</p>
                            </div>
                            <div>
                                <p className="text-sm text-gray-500">일시간합계 / 주시간합계</p>
                                <p className="text-lg font-semibold">
                                    {userSummary.daily_logged_hours.toFixed(2)}h / {userSummary.total_logged_hours.toFixed(2)}h
                                </p>
                            </div>
                            <div>
                                <p className="text-sm text-gray-500">40h 기준 비율</p>
                                <p className="text-lg font-semibold">
                                    <span className={userSummary.ratio_40h >= 100 ? 'text-red-600' : userSummary.ratio_40h >= 80 ? 'text-yellow-600' : 'text-green-600'}>
                                        {userSummary.ratio_40h.toFixed(2)}%
                                    </span>
                                </p>
                            </div>
                            <div>
                                <p className="text-sm text-gray-500">Story Rate 기준 비율</p>
                                <p className="text-lg font-semibold">
                                    <span className={userSummary.ratio_story_rate >= 100 ? 'text-red-600' : userSummary.ratio_story_rate >= 80 ? 'text-yellow-600' : 'text-green-600'}>
                                        {userSummary.ratio_story_rate.toFixed(2)}%
                                    </span>
                                </p>
                            </div>
                        </div>
                    </div>

                    {/* Project별 Task 목록 */}
                    <div className="px-6 py-4">
                        {userSummary.projects.map((project) => (
                            <div key={project.project_id} className="mb-6 last:mb-0">
                                <h3 className="text-md font-semibold mb-3">{project.project_name}</h3>
                                <table className="min-w-full divide-y divide-gray-300">
                                    <thead>
                                        <tr>
                                            <th scope="col" className="py-3.5 pl-4 pr-3 text-left text-sm font-semibold sm:pl-0 w-3/12">Task Name</th>
                                            <th scope="col" className="px-3 py-3.5 text-left text-sm font-semibold w-1/12">Status</th>
                                            <th scope="col" className="px-3 py-3.5 text-left text-sm font-semibold w-1/12">Est. Time</th>
                                            <th scope="col" className="px-3 py-3.5 text-left text-sm font-semibold w-1/12">Log Time</th>
                                            <th scope="col" className="px-3 py-3.5 text-left text-sm font-semibold w-1/12">비율</th>
                                            {userSummary.user_id === user?.id && (
                                                <th scope="col" className="px-3 py-3.5 text-left text-sm font-semibold w-2/12">Actions</th>
                                            )}
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-gray-200">
                                        {project.tasks.map((task) => (
                                            <tr key={task.task_id}>
                                                <td className="whitespace-nowrap py-4 pl-4 pr-3 text-sm font-medium sm:pl-0 truncate max-w-0">
                                                    <div className="truncate" title={task.task_name}>{task.task_name}</div>
                                                </td>
                                                <td className="whitespace-nowrap px-3 py-4 text-sm text-gray-500">
                                                    <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${task.status === 'Planed' ? 'bg-yellow-100 text-yellow-800' :
                                                        task.status === 'Doing' ? (task.end_date && task.end_date < weekStart ? 'bg-pink-100 text-pink-800' : 'bg-blue-100 text-blue-800') :
                                                            'bg-green-100 text-green-800'
                                                        }`}>
                                                        {task.status}
                                                    </span>
                                                </td>
                                                <td className="whitespace-nowrap px-3 py-4 text-sm text-gray-500">{task.estimated_hours || '-'}h</td>
                                                <td className="whitespace-nowrap px-3 py-4 text-sm text-gray-500">{task.logged_hours.toFixed(2)}h</td>
                                                <td className="whitespace-nowrap px-3 py-4 text-sm text-gray-500">
                                                    <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${task.ratio >= 100 ? 'bg-red-100 text-red-800' :
                                                        task.ratio >= 80 ? 'bg-yellow-100 text-yellow-800' :
                                                            'bg-green-100 text-green-800'
                                                        }`}>
                                                        {task.ratio.toFixed(2)}%
                                                    </span>
                                                </td>
                                                {userSummary.user_id === user?.id && (
                                                    <td className="whitespace-nowrap px-3 py-4 text-sm text-gray-500">
                                                        <div className="flex gap-2">
                                                            {task.status === 'Finish' ? (
                                                                <button
                                                                    type="button"
                                                                    onClick={() => onDoIt(task.task_id)}
                                                                    className="rounded-md bg-blue-600 px-2 py-1 text-xs font-semibold text-white shadow-sm hover:bg-blue-500"
                                                                >
                                                                    DoIt
                                                                </button>
                                                            ) : (
                                                                <>
                                                                    <button
                                                                        type="button"
                                                                        onClick={() => onLogTime(task.task_id, task.task_name)}
                                                                        className="rounded-md bg-indigo-600 px-2 py-1 text-xs font-semibold text-white shadow-sm hover:bg-indigo-500"
                                                                    >
                                                                        Log Time
                                                                    </button>
                                                                    <button
                                                                        type="button"
                                                                        onClick={() => onFinish(task.task_id)}
                                                                        className="rounded-md bg-green-600 px-2 py-1 text-xs font-semibold text-white shadow-sm hover:bg-green-500"
                                                                    >
                                                                        Finish
                                                                    </button>
                                                                </>
                                                            )}
                                                        </div>
                                                    </td>
                                                )}
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        ))}
                    </div>
                </div>
            ))}
        </div>
    );
}
