# End-to-End (E2E) Test Scenarios

These scenarios are based on the current frontend screen definitions (`src/pages/*.jsx`) and backend schema definitions (`app/schemas/*.py`).

## Prerequisites
- Backend is running on `http://localhost:8000` (or configured API URL).
- Frontend is running on `http://localhost:5173`.
- Database is initialized.
- Admin account exists (Superuser) and at least one Regular User exists.

---

## Scenario 1: User Management (Admin Only)
**Goal:** Verify that an administrator can manage user accounts.

1.  **Login**
    *   Navigate to `/login`.
    *   Enter Admin email and password.
    *   Click "Sign in".
    *   **Expectation:** Redirect to `/` (Dashboard).

2.  **Create User**
    *   Navigate to `/users`.
    *   Click "Add User".
    *   Fill in:
        *   Email: `testuser@example.com`
        *   Password: `password123`
        *   Full Name: "Test User"
        *   Story Rate: `1.0`
        *   Role: `User` (not Superuser)
        *   Status: `Active`
    *   Submit form.
    *   **Expectation:** User list updates, showing "Test User".

3.  **Verify User List**
    *   Check columns: Name, Email, Story Rate, Role, Status.
    *   **Expectation:** `testuser@example.com` is visible with correct details.

---

## Scenario 2: Project Management
**Goal:** Verify project creation and listing.

1.  **Navigate to Projects**
    *   Click "Projects" in navigation (if available) or go to `/projects`.

2.  **Create Project**
    *   Click "Add Project".
    *   Fill in:
        *   Project Name: "E2E Test Project"
        *   Description: "Project for E2E testing"
        *   BM No: "BM-001"
        *   Group: `BigData` | `Cloud` | `Else` (Select one)
        *   Start Date: `[Current Date]`
        *   End Date: `[Next Month]`
        *   Active: Checked
    *   Click "Save".
    *   **Expectation:** Modal closes, "E2E Test Project" appears in the list.

3.  **Filter Projects**
    *   Toggle "Active only" checkbox.
    *   **Expectation:** List filters accordingly (if inactive projects exist).

---

## Scenario 3: Task Management
**Goal:** Verify task creation and assignment to users.

1.  **Navigate to Tasks**
    *   Click "Tasks" in navigation or click the Project Name "E2E Test Project" in the Projects list.
    *   **Expectation:** Redirect to `/tasks?project_id=...`.

2.  **Create Task**
    *   Click "Add Task".
    *   Fill in:
        *   Task Name: "E2E Task 1"
        *   Description: "Task for testing time logging"
        *   Project: "E2E Test Project" (Should be pre-selected if navigated from Project)
        *   Est. Hours: `10`
        *   Story Point: `1`
        *   Status: `Planed`
        *   Start Date: `[Current Date]`
        *   Assignees: Select "Test User" (created in Scenario 1).
    *   Click "Save".
    *   **Expectation:** "E2E Task 1" appears in the Task list.

3.  **List Verification**
    *   Verify columns: Name, Project, Start Date, Status, Assignees.
    *   **Expectation:** Assignee "Test User" is shown.

---

## Scenario 4: Time Logging (Core Workflow)
**Goal:** Verify a user can log time and it updates the system correctly.

1.  **Login as Regular User**
    *   Logout Admin.
    *   Login as `testuser@example.com`.

2.  **Dashboard - Log Time**
    *   Navigate to `/`.
    *   Locate "E2E Test Project" > "E2E Task 1".
    *   Click "Log Time" button.
    *   **Input Form:**
        *   Date: `[Today]` (Default)
        *   Minutes: `90` (Verify label is "Minutes")
        *   Description: "Working on E2E test"
    *   Click "Save".
    *   **Expectation:**
        *   Modal closes.
        *   Dashboard table updates: "Log Time" column for the task should increase by `1.5` hours.
        *   "비율" (Ratio) updates.

3.  **Time Entries - Verify & Edit**
    *   Navigate to `/time-entries`.
    *   Locate the entry for "E2E Task 1".
    *   **Expectation:**
        *   Hours column shows `1.50`.
        *   Description column shows "Working on E2E tes..." (Truncated).
    *   Click "Edit" (Pencil icon).
    *   Change "Minutes" to `120` (2 hours).
    *   Click "Update".
    *   **Expectation:** Entry updates to `2.00` hours.

4.  **Task Status Update**
    *   In Dashboard, click "Finish" for "E2E Task 1".
    *   Confirm dialog.
    *   **Expectation:** Task Status badge changes to `Finish`.
    *   Action button changes to "DoIt" (to reopen).

---

## Scenario 5: Dashboard Analysis & Export
**Goal:** Verify data aggregation and export functionality.

1.  **Date Navigation**
    *   Navigate to Dashboard `/`.
    *   Use "Previous Week" / "Next Week" buttons.
    *   **Expectation:** Date range at the top updates. Data refreshes.

2.  **Download CSV**
    *   Click "Download CSV".
    *   **Expectation:** Browser downloads `dashboard_all_[date].csv`.
    *   **Content Check:** The CSV should contain:
        *   User Name, Est. Time, Log Time, Project Info, Task Info.
        *   The logged time (`2.00` hours) for "E2E Task 1" should be present.
