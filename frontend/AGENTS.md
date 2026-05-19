# Frontend AGENTS.md

Guidelines for AI coding assistants working on the TimeFact frontend codebase.

## Project Overview

React 19 + Vite frontend for TimeFact time tracking system with modern state management and responsive UI.

## Essential Commands

```bash
cd frontend

npm install                   # Install dependencies
npm run dev                   # Start dev server (localhost:5173)
npm run build                 # Production build
npm run preview               # Preview production build
npm run lint                  # Run ESLint
```

## Technology Stack

- **React**: 19.2.0 (function components with hooks)
- **Build Tool**: Vite 7.2.4
- **Router**: React Router 7.12.0
- **State Management**: TanStack Query 5.90.19 (server state)
- **Form Handling**: React Hook Form 7.71.1
- **HTTP Client**: Axios 1.13.2
- **Styling**: Tailwind CSS 4.1.18
- **UI Components**: Headless UI 2.2.9
- **Icons**: Heroicons 2.2.0
- **Date Handling**: date-fns 4.1.0 + react-datepicker 9.1.0

## Directory Structure

```
src/
├── components/          # Reusable UI components
│   ├── Layout.jsx       # Main layout with sidebar and navigation
│   └── Toast.jsx        # Toast notification display
├── context/             # React Context providers
│   ├── AuthContext.jsx  # Authentication state & JWT handling
│   └── ToastContext.jsx # Toast notification system
├── pages/               # Page components (routes)
│   ├── Login.jsx        # Login page
│   ├── Dashboard.jsx    # Weekly dashboard with time logging
│   ├── Projects.jsx     # Project management
│   ├── Tasks.jsx        # Task management
│   ├── TimeEntries.jsx  # Time entry logging
│   ├── Users.jsx        # User list
│   └── UserForm.jsx     # User create/edit form
├── lib/                 # Utilities
│   └── api.js           # Axios instance with interceptors
├── App.jsx              # Main app with routing
├── main.jsx             # React entry point
└── index.css            # Tailwind imports
```

## Code Style Guidelines

### Component Structure

Use function components exclusively with hooks:

```jsx
import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';

export default function MyComponent() {
  const [localState, setLocalState] = useState(null);
  const queryClient = useQueryClient();
  
  const { data, isLoading, error } = useQuery({
    queryKey: ['resource'],
    queryFn: fetchResource
  });
  
  const mutation = useMutation({
    mutationFn: createResource,
    onSuccess: () => {
      queryClient.invalidateQueries(['resource']);
    }
  });
  
  const { register, handleSubmit } = useForm();
  
  if (isLoading) return <div>Loading...</div>;
  if (error) return <div>Error: {error.message}</div>;
  
  return (
    <div className="space-y-4">
      {/* Component JSX */}
    </div>
  );
}
```

### Naming Conventions

- **Components**: `PascalCase.jsx`
- **Variables/Functions**: `camelCase`
- **Constants**: `UPPER_SNAKE_CASE`
- **CSS Classes**: Tailwind utility classes

### State Management

#### Server State (TanStack Query)

```jsx
const { data: projects } = useQuery({
  queryKey: ['projects'],
  queryFn: async () => {
    const res = await api.get('/projects/');
    return res.data;
  }
});

const createMutation = useMutation({
  mutationFn: (newProject) => api.post('/projects/', newProject),
  onSuccess: () => {
    queryClient.invalidateQueries(['projects']);
    setIsOpen(false);
  }
});
```

#### Client State (React Context)

```jsx
import { useAuth } from '../context/AuthContext';

function MyComponent() {
  const { user, login, logout } = useAuth();
  
  if (!user) return <Navigate to="/login" />;
  
  return <div>Welcome, {user.full_name}</div>;
}
```

#### Local State (useState)

```jsx
const [isOpen, setIsOpen] = useState(false);
const [selectedId, setSelectedId] = useState(null);
```

### Form Handling

Use React Hook Form for all forms:

```jsx
const { register, handleSubmit, reset, setValue } = useForm({
  defaultValues: {
    name: '',
    description: ''
  }
});

const onSubmit = (data) => {
  mutation.mutate(data);
};

<form onSubmit={handleSubmit(onSubmit)}>
  <input 
    {...register("name", { required: true })} 
    className="block w-full rounded-md border-0 py-1.5"
  />
  <button type="submit">Submit</button>
</form>
```

### Styling with Tailwind CSS

```jsx
import clsx from 'clsx';

<button
  className={clsx(
    'px-4 py-2 rounded-md font-medium transition-colors',
    {
      'bg-blue-600 text-white hover:bg-blue-700': variant === 'primary',
      'bg-gray-200 text-gray-900 hover:bg-gray-300': variant === 'secondary',
    },
    className
  )}
>
  {children}
</button>
```

### API Integration

All API calls go through `lib/api.js`:

```jsx
import api from '../lib/api.js';

const response = await api.get('/projects/');
const newProject = await api.post('/projects/', projectData);
const updated = await api.put(`/projects/${id}`, updates);
await api.delete(`/projects/${id}`);
```

JWT token is automatically added to request headers via interceptor.

### Error Handling

```jsx
const { data, isLoading, error } = useQuery({
  queryKey: ['projects'],
  queryFn: fetchProjects
});

if (isLoading) return <div className="text-center py-12">Loading...</div>;

if (error) {
  return (
    <div className="text-center py-12 text-red-600">
      Error loading projects: {error.message}
    </div>
  );
}
```

### Date Handling

Use date-fns for date manipulation and react-datepicker for selection:

```jsx
import { format, startOfWeek, addWeeks } from 'date-fns';
import DatePicker from 'react-datepicker';

const [selectedDate, setSelectedDate] = useState(new Date());
const formattedDate = format(selectedDate, 'yyyy-MM-dd');

<DatePicker
  selected={selectedDate}
  onChange={(date) => setSelectedDate(date)}
  dateFormat="yyyy-MM-dd"
  className="rounded-md border-0 py-1.5"
/>
```

## Routing Pattern

```jsx
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';

<BrowserRouter>
  <Routes>
    <Route path="/login" element={<Login />} />
    <Route element={<PrivateRoute />}>
      <Route path="/" element={<Dashboard />} />
      <Route path="/projects" element={<Projects />} />
      <Route path="/tasks" element={<Tasks />} />
    </Route>
  </Routes>
</BrowserRouter>
```

## Common Patterns

### Modal/Dialog Pattern

```jsx
import { Dialog } from '@headlessui/react';

const [isOpen, setIsOpen] = useState(false);

<Dialog open={isOpen} onClose={() => setIsOpen(false)}>
  <div className="fixed inset-0 bg-black/30" aria-hidden="true" />
  <div className="fixed inset-0 flex items-center justify-center p-4">
    <Dialog.Panel className="bg-white rounded p-6 max-w-md">
      <Dialog.Title className="text-lg font-semibold">Title</Dialog.Title>
      {/* Content */}
    </Dialog.Panel>
  </div>
</Dialog>
```

### Toast Notification Pattern

```jsx
import { useToast } from '../context/ToastContext';

function MyComponent() {
  const { showToast } = useToast();
  
  const handleSuccess = () => {
    showToast('Operation successful!', 'success');
  };
  
  const handleError = () => {
    showToast('Something went wrong', 'error');
  };
}
```

### Table Display Pattern

```jsx
<table className="min-w-full divide-y divide-gray-300">
  <thead>
    <tr>
      <th className="py-3.5 pl-4 pr-3 text-left text-sm font-semibold">
        Name
      </th>
      <th className="px-3 py-3.5 text-left text-sm font-semibold">
        Status
      </th>
    </tr>
  </thead>
  <tbody className="divide-y divide-gray-200">
    {data.map((item) => (
      <tr key={item.id}>
        <td className="whitespace-nowrap py-4 pl-4 pr-3 text-sm">
          {item.name}
        </td>
        <td className="whitespace-nowrap px-3 py-4 text-sm">
          {item.status}
        </td>
      </tr>
    ))}
  </tbody>
</table>
```

## Development Workflow

1. **New Feature Development**:
   - Create page component in `pages/`
   - Add route in `App.jsx`
   - Integrate with API using TanStack Query
   - Add to navigation in `Layout.jsx`

2. **Adding New API Endpoint**:
   - No need to modify `lib/api.js` unless adding interceptor logic
   - Use `api.get()`, `api.post()`, etc. directly in components

3. **Form Creation**:
   - Use React Hook Form
   - Add validation rules in `register()`
   - Handle submission with `useMutation`

4. **Styling**:
   - Use Tailwind utility classes
   - Use `clsx` for conditional classes
   - Follow responsive design patterns (sm, md, lg breakpoints)

## Environment Variables

Create `.env` file in frontend directory:

```env
VITE_API_BASE_URL=/api/v1
```

Access in code:
```js
const apiUrl = import.meta.env.VITE_API_BASE_URL || '/api/v1';
```

## Common Issues & Solutions

- **CORS Errors**: Backend must include frontend URL in CORS origins
- **Token Expiration**: API interceptor handles 403 with toast notification
- **Build Errors**: Clear `node_modules` and run `npm install`
- **Lint Errors**: Run `npm run lint` before committing
- **Date Picker Issues**: Ensure `react-datepicker/dist/react-datepicker.css` is imported

## Performance Guidelines

- Use TanStack Query for automatic caching
- Avoid unnecessary re-renders with proper dependency arrays
- Use `useMemo` for expensive computations
- Use `useCallback` for event handlers passed as props
- Lazy load components with `React.lazy()` for code splitting

## Security Considerations

- JWT tokens stored in localStorage (accessible to XSS)
- Use HTTPOnly cookies for production if security is critical
- Validate all user input with React Hook Form
- Sanitize data before rendering
- Role-based access control via AuthContext
