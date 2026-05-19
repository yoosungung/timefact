# TimeFact Frontend

React 19 frontend application for TimeFact - R&D task tracking and time logging system.

## Tech Stack

- **Framework**: React 19.2.0
- **Build Tool**: Vite 7.2.4
- **Router**: React Router 7.12.0
- **State Management**: TanStack Query 5.90.19
- **Form Handling**: React Hook Form 7.71.1
- **HTTP Client**: Axios 1.13.2
- **Styling**: Tailwind CSS 4.1.18
- **UI Components**: Headless UI 2.2.9
- **Icons**: Heroicons 2.2.0

## Features

- 🔐 **Authentication**: JWT-based login with automatic token refresh
- 📊 **Dashboard**: Weekly task overview with time tracking and CSV export
- 📁 **Project Management**: CRUD operations for projects with date ranges
- ✅ **Task Management**: Create and assign tasks to team members
- ⏱️ **Time Logging**: Log work hours with datetime precision
- 👥 **User Management**: Admin panel for user CRUD operations
- 🎨 **Responsive UI**: Mobile-first design with Tailwind CSS
- 🔔 **Notifications**: Toast system for user feedback

## Getting Started

### Prerequisites

- Node.js 18+ 
- npm or yarn

### Installation

```bash
cd frontend
npm install
```

### Development

```bash
npm run dev
```

The app will be available at `http://localhost:5173`

### Build

```bash
npm run build
```

Production build output will be in `dist/` directory.

### Preview Production Build

```bash
npm run preview
```

### Linting

```bash
npm run lint
```

## Project Structure

```
src/
├── components/          # Reusable UI components
│   ├── Layout.jsx       # Main layout with sidebar navigation
│   └── Toast.jsx        # Toast notification component
├── context/             # React Context providers
│   ├── AuthContext.jsx  # Authentication state
│   └── ToastContext.jsx # Toast notification state
├── pages/               # Page components (routes)
│   ├── Login.jsx        # Login page
│   ├── Dashboard.jsx    # Main dashboard
│   ├── Projects.jsx     # Project management
│   ├── Tasks.jsx        # Task management
│   ├── TimeEntries.jsx  # Time entry logging
│   ├── Users.jsx        # User list
│   └── UserForm.jsx     # User create/edit
├── lib/                 # Utilities
│   └── api.js           # Axios instance with interceptors
├── App.jsx              # Main app with routing
└── main.jsx             # Entry point
```

## Environment Variables

Create a `.env` file in the frontend directory:

```env
VITE_API_BASE_URL=/api/v1
```

## Key Dependencies

### UI & Styling
- `tailwindcss` - Utility-first CSS framework
- `@headlessui/react` - Unstyled accessible UI components
- `@heroicons/react` - SVG icons
- `clsx` - Conditional CSS class utility
- `tailwind-merge` - Merge Tailwind classes

### State & Data
- `@tanstack/react-query` - Server state management
- `react-hook-form` - Form state and validation
- `axios` - HTTP client

### Routing & Navigation
- `react-router-dom` - Client-side routing

### Date Handling
- `date-fns` - Date utility library
- `react-datepicker` - Date picker component

## API Integration

The frontend communicates with the backend API at `/api/v1` (configurable).

Authentication uses JWT tokens stored in localStorage and automatically attached to requests via Axios interceptors.

## State Management

### Server State (TanStack Query)
- Manages API data fetching, caching, and synchronization
- Automatic background refetching
- Optimistic updates for mutations

### Authentication State (React Context)
- User profile and authentication status
- JWT token management
- Login/logout functionality

### UI State (React Context)
- Toast notifications
- Auto-dismiss after 5 seconds

### Local State (useState)
- Component-specific state
- Form inputs
- Modal visibility

## Development Guidelines

### Component Pattern

```jsx
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import api from '../lib/api';

export default function MyPage() {
  const queryClient = useQueryClient();
  const { register, handleSubmit } = useForm();
  
  const { data, isLoading } = useQuery({
    queryKey: ['resource'],
    queryFn: async () => {
      const res = await api.get('/resource/');
      return res.data;
    }
  });
  
  const mutation = useMutation({
    mutationFn: (data) => api.post('/resource/', data),
    onSuccess: () => {
      queryClient.invalidateQueries(['resource']);
    }
  });
  
  const onSubmit = (formData) => {
    mutation.mutate(formData);
  };
  
  if (isLoading) return <div>Loading...</div>;
  
  return (
    <form onSubmit={handleSubmit(onSubmit)}>
      {/* Form fields */}
    </form>
  );
}
```

### Styling Pattern

Use Tailwind utility classes with responsive modifiers:

```jsx
<div className="space-y-4 p-4 md:p-6 lg:p-8">
  <button className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700">
    Submit
  </button>
</div>
```

### Form Validation

```jsx
<input 
  {...register("email", { 
    required: "Email is required",
    pattern: {
      value: /^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}$/i,
      message: "Invalid email address"
    }
  })} 
  className="block w-full rounded-md"
/>
{errors.email && (
  <p className="mt-1 text-sm text-red-600">{errors.email.message}</p>
)}
```

## Common Tasks

### Add New Page

1. Create component in `src/pages/MyPage.jsx`
2. Add route in `src/App.jsx`:
   ```jsx
   <Route path="/my-page" element={<MyPage />} />
   ```
3. Add navigation link in `src/components/Layout.jsx`

### Add New API Endpoint

Use the API client directly:

```jsx
import api from '../lib/api';

const { data } = useQuery({
  queryKey: ['new-resource'],
  queryFn: async () => {
    const res = await api.get('/new-endpoint/');
    return res.data;
  }
});
```

### Display Toast Notification

```jsx
import { useToast } from '../context/ToastContext';

function MyComponent() {
  const { showToast } = useToast();
  
  const handleClick = () => {
    showToast('Success message', 'success');
  };
}
```

## Browser Support

- Chrome (latest)
- Firefox (latest)
- Safari (latest)
- Edge (latest)

## Troubleshooting

### CORS Errors
Ensure backend includes frontend URL in CORS origins configuration.

### Token Expired
The app automatically shows a toast and redirects to login on 403 errors.

### Build Errors
Try clearing cache and reinstalling:
```bash
rm -rf node_modules package-lock.json
npm install
```

### Lint Errors
Run ESLint to identify issues:
```bash
npm run lint
```

## Performance

- **Code Splitting**: Automatic via Vite
- **Tree Shaking**: Unused code eliminated in production
- **Lazy Loading**: Routes can be lazy loaded with React.lazy()
- **Caching**: TanStack Query caches all API responses
- **Optimistic Updates**: UI updates before server response

## License

Internal use only.
