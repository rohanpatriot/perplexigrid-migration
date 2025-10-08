---
inclusion: always
---

# User Authentication and Project Management Flows

## Overview

PerplexiGrid provides secure user authentication and comprehensive project management capabilities through Supabase Auth integration. Users can register, login, manage projects, and collaborate with others through a streamlined interface.

## User Registration Flow

### Registration Process
```mermaid
sequenceDiagram
    participant U as User
    participant F as Frontend
    participant S as Supabase Auth
    participant E as Email Service
    
    U->>F: Navigate to /signup
    U->>F: Enter email and password
    F->>F: Validate form inputs
    F->>S: supabase.auth.signUp({email, password})
    S->>E: Send confirmation email
    S->>F: Return user data (unconfirmed)
    F->>U: Show confirmation dialog
    U->>E: Click email confirmation link
    E->>S: Confirm user account
    S->>F: Redirect to application
    F->>U: Navigate to /projects
```

### Registration Implementation
```typescript
// Signup form handling
const handleSubmit = async (e: React.FormEvent) => {
  e.preventDefault();
  
  if (!form.email || !form.password) {
    setError("Please enter both email and password");
    return;
  }

  setLoading(true);
  setError("");

  try {
    const { data, error } = await supabase.auth.signUp(form);
    
    if (error) throw new Error(error.message);
    if (data?.user) setShowConfirmation(true);
  } catch (err: any) {
    setError(err.message || "An unexpected error occurred.");
  } finally {
    setLoading(false);
  }
};
```

### Registration Features
- **Email/Password Registration**: Standard email-based account creation
- **Google OAuth Integration**: One-click registration with Google accounts
- **Email Confirmation**: Required email verification before account activation
- **Form Validation**: Client-side validation for email format and password requirements
- **Error Handling**: Clear error messages for duplicate accounts and validation failures

## User Login Flow

### Login Process
```mermaid
sequenceDiagram
    participant U as User
    participant F as Frontend
    participant S as Supabase Auth
    participant D as Database
    
    U->>F: Navigate to /login
    U->>F: Enter credentials (email/password or Google)
    F->>F: Validate form inputs
    F->>S: supabase.auth.signInWithPassword() or signInWithOAuth()
    S->>S: Verify credentials
    S->>F: Return session with JWT token
    F->>F: Store session in context
    F->>D: Fetch user projects
    F->>U: Redirect to /projects
```

### Login Implementation
```typescript
// Login hook implementation
export const useLogin = () => {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!email || !password) {
      setError("Please enter both email and password");
      return;
    }

    setLoading(true);
    setError("");

    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (error) {
        setError(error.message);
      } else if (data.user) {
        navigate("/projects");
      }
    } catch {
      setError("An unexpected error occurred. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return { email, setEmail, password, setPassword, error, loading, handleSubmit };
};
```

### Authentication Features
- **Multiple Login Methods**: Email/password and Google OAuth
- **Session Management**: Automatic JWT token handling and refresh
- **Remember Me**: Persistent sessions across browser sessions
- **Password Reset**: Forgot password functionality with email reset links
- **Protected Routes**: Automatic redirection for unauthenticated users

## Session Management

### Session Lifecycle
```typescript
// Session initialization and management
useEffect(() => {
  const initAuth = async () => {
    const { data } = await supabase.auth.getSession();
    setSession(data.session);
  };

  const { data: listener } = supabase.auth.onAuthStateChange(
    (_event, session) => setSession(session)
  );

  return () => listener?.subscription.unsubscribe();
}, []);
```

### Session Features
- **Automatic Token Refresh**: JWT tokens refreshed automatically before expiration
- **Cross-Tab Synchronization**: Session state synchronized across browser tabs
- **Secure Storage**: Session data stored securely in browser
- **Logout Handling**: Complete session cleanup on logout

## Project Management Workflows

### Project Creation Flow
```mermaid
sequenceDiagram
    participant U as User
    participant F as Frontend
    participant D as Database
    
    U->>F: Click "Add Project" button
    F->>F: Open AddProjectModal
    U->>F: Enter project name and description
    F->>F: Validate form inputs
    F->>D: API.projects.create(name, description)
    D->>D: Insert project with user_id
    D->>F: Return created project
    F->>F: Update projects list
    F->>F: Close modal and show success message
    F->>U: Display updated projects list
```

### Project Creation Implementation
```typescript
// Project creation API
async create(name: string, description: string): Promise<Project> {
  const user_id = (await supabase.auth.getUser()).data.user?.id;
  const newProject = {
    name: name || "Untitled Project",
    description: description || "",
    user_id: user_id,
    sources_number: 0,
    widgets_number: 0,
  };

  const { data, error } = await supabase
    .from("projects")
    .insert(newProject)
    .select()
    .single();
    
  if (error) throw error;
  return data as Project;
}
```

### Project Management Features
- **CRUD Operations**: Create, read, update, and delete projects
- **Metadata Tracking**: Automatic counting of widgets and data sources
- **User Isolation**: Row Level Security ensures users only see their projects
- **Validation**: Form validation for project names and descriptions
- **Error Handling**: Comprehensive error handling with user feedback

## Project Sharing and Collaboration

### Project Sharing Flow
```mermaid
sequenceDiagram
    participant U as User
    participant F as Frontend
    participant D as Database
    participant E as Email Service
    participant C as Collaborator
    
    U->>F: Click "Share" button
    F->>F: Open ShareModal
    U->>F: Enter collaborator email
    F->>D: Update project.shared_with array
    D->>F: Confirm update
    F->>E: Send invitation email with share link
    E->>C: Deliver invitation email
    C->>F: Click share link
    F->>F: Display shared project (read-only)
```

### Sharing Implementation
```typescript
// Project sharing functionality
const handleAddCollaborator = async () => {
  if (!email.trim() || !email.includes("@")) {
    showSnackbar("Please enter a valid email address.", "error");
    return;
  }

  if (collaborators.some((c) => c.email === email)) {
    showSnackbar("This user has already been invited.", "error");
    return;
  }

  const newCollaborators = [...collaborators, { id: email, email }];
  setCollaborators(newCollaborators);
  
  try {
    await updateSharedWith(projectId, newCollaborators.map(c => c.email));
    showSnackbar(`${email} has been invited to collaborate.`, "success");
    handleSendEmail(email);
    setEmail("");
  } catch (error) {
    console.error("Failed to add collaborator:", error);
    showSnackbar("Failed to add collaborator", "error");
    setCollaborators(collaborators); // Revert on failure
  }
};
```

### Collaboration Features
- **Email Invitations**: Send invitation emails with secure share links
- **Read-Only Access**: Shared projects are view-only for collaborators
- **Collaborator Management**: Add and remove collaborators from projects
- **Share Link Generation**: Generate secure, time-limited share links
- **Permission Control**: Project owners maintain full control

## User Profile Management

### Profile Access Flow
```mermaid
sequenceDiagram
    participant U as User
    participant F as Frontend
    participant S as Supabase Auth
    
    U->>F: Click user avatar
    F->>F: Open user menu
    U->>F: Select "My profile"
    F->>S: Fetch user metadata
    S->>F: Return user data (email, avatar)
    F->>F: Display ProfileModal
    F->>U: Show user information
```

### Profile Management Features
- **User Information Display**: Show email and avatar from authentication provider
- **Google Profile Integration**: Automatic avatar and email from Google OAuth
- **Settings Access**: Quick access to application settings
- **Logout Functionality**: Secure logout with session cleanup

## Security Implementation

### Row Level Security Policies
```sql
-- Project access control
CREATE POLICY "Users can only access their own projects" 
ON projects FOR ALL 
USING (auth.uid() = user_id);

-- Shared project access
CREATE POLICY "Users can access shared projects" 
ON projects FOR SELECT 
USING (
  auth.uid() = user_id OR 
  auth.email() = ANY(shared_with)
);
```

### Security Features
- **JWT Authentication**: Secure token-based authentication
- **Row Level Security**: Database-level access control
- **CORS Protection**: Restricted cross-origin requests
- **Input Validation**: Server-side validation for all inputs
- **Session Security**: Secure session storage and management

## Error Handling and User Experience

### Error Handling Patterns
```typescript
// Comprehensive error handling
try {
  const result = await API.projects.create(name, description);
  showSnackbar("Project created successfully", "success");
} catch (error: any) {
  const message = error?.message || "";
  const errorMessage = message === "duplicate" 
    ? "A project with this name already exists."
    : "Unexpected error. Please try again.";
  showSnackbar(errorMessage, "error");
}
```

### User Experience Features
- **Loading States**: Visual feedback during async operations
- **Success Messages**: Confirmation of successful actions
- **Error Messages**: Clear, actionable error messages
- **Form Validation**: Real-time validation with helpful hints
- **Responsive Design**: Optimized for desktop and mobile devices

## Reference Files
- Login Page: #[[file:client/src/app/auth/pages/LoginPage.tsx]]
- Signup Page: #[[file:client/src/app/auth/pages/SignupPage.tsx]]
- Projects Page: #[[file:client/src/app/projects/pages/ProjectsPage.tsx]]
- Share Modal: #[[file:client/src/app/dashboard/components/share/ShareModal.tsx]]
- User Menu: #[[file:client/src/shared/components/UserMenu.tsx]]
- Profile Modal: #[[file:client/src/shared/components/ProfileModal.tsx]]
- Login Hook: #[[file:client/src/app/auth/hooks/useLogin.ts]]
- Projects API: #[[file:client/src/app/api/projects.ts]]
- Projects Hook: #[[file:client/src/app/projects/hooks/useProjects.ts]]