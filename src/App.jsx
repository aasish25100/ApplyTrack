
import { useState, useEffect } from 'react'
import './App.css'

function App() {
  const [applications, setApplications] = useState(() => {
    try {
      const savedApplications = localStorage.getItem('applications')

      if (!savedApplications) return []

      const parsedApplications = JSON.parse(savedApplications)
      return Array.isArray(parsedApplications) ? parsedApplications : []
    } catch (error) {
      console.error('Unable to load saved applications:', error)
      return []
    }
  })

  useEffect(() => {
    try {
      localStorage.setItem('applications', JSON.stringify(applications))
    } catch (error) {
      console.error('Unable to save applications:', error)
    }
  }, [applications])

  const [showForm, setShowForm] = useState(false)
  const [activePage, setActivePage] = useState('Dashboard')
  const [selectedApplication, setSelectedApplication] = useState(null)
  const [editingId, setEditingId] = useState(null)
  const [formError, setFormError] = useState('')

  const [company, setCompany] = useState('')
  const [jobTitle, setJobTitle] = useState('')
  const [status, setStatus] = useState('Applied')
  const [date, setDate] = useState('')

  const [interviewDate, setInterviewDate] = useState('')
  const [interviewTime, setInterviewTime] = useState('')
  const [interviewRound, setInterviewRound] = useState('Technical')
  const [interviewMode, setInterviewMode] = useState('Online')
  const [interviewNotes, setInterviewNotes] = useState('')

  const [searchTerm, setSearchTerm] = useState('')
  const [companySearch, setCompanySearch] = useState('')
  const [filterStatus, setFilterStatus] = useState('All')
  const [sortOrder, setSortOrder] = useState('newest')

  function resetForm() {
    setCompany('')
    setJobTitle('')
    setStatus('Applied')
    setDate('')
    setEditingId(null)

    setInterviewDate('')
    setInterviewTime('')
    setInterviewRound('Technical')
    setInterviewMode('Online')
    setInterviewNotes('')
    setFormError('')
  }
function closeForm() {
  setShowForm(false)
  resetForm()
}
function addApplication(e) {
  e.preventDefault()

  if (!company.trim() || !date) {
  setFormError('Please enter the company name and application date.')
  return
}

const currentDate = new Date()
const today = [
  currentDate.getFullYear(),
  String(currentDate.getMonth() + 1).padStart(2, '0'),
  String(currentDate.getDate()).padStart(2, '0')
].join('-')

if (date > today) {
  setFormError('Application date cannot be in the future.')
  return
}

if (status === 'Interview' && interviewDate) {
  if (interviewDate < date) {
    setFormError('Interview date cannot be earlier than application date.')
    return
  }

  if (interviewDate < today) {
    setFormError('Interview date cannot be in the past.')
    return
  }
}

setFormError('')

  const newApplication = {
    id: editingId ?? Date.now(),
    company: company.trim(),
    jobTitle: jobTitle.trim(),
    status,
    date,
    interviewDate,
    interviewTime,
    interviewRound,
    interviewMode,
    interviewNotes
  }

  if (editingId !== null) {
    setApplications(currentApplications =>
      currentApplications.map(app =>
        app.id === editingId ? newApplication : app
      )
    )
  } else {
    setApplications(currentApplications => [
      ...currentApplications,
      newApplication
    ])
  }

 console.log('Application saved. Closing form...')
closeForm()
}


  function deleteApplication(id) {
    setApplications(currentApplications =>
      currentApplications.filter(app => app.id !== id)
    )

    if (editingId === id) {
      closeForm()
    }
  }
  function exportData() {
  const data = JSON.stringify(applications, null, 2)

  const blob = new Blob([data], {
    type: 'application/json'
  })

  const url = URL.createObjectURL(blob)

  const link = document.createElement('a')
  link.href = url
  link.download = 'applytrack-backup.json'

  link.click()

  URL.revokeObjectURL(url)
}
function importData(event) {
  const file = event.target.files[0]

  if (!file) return

  const reader = new FileReader()

  reader.onload = e => {
    try {
      const importedData = JSON.parse(e.target.result)

      if (!Array.isArray(importedData)) {
        alert('Invalid backup file.')
        return
      }

      const seenIds = new Set()
      const validData = importedData.filter(app => {
        const isValid =
          app &&
          Number.isSafeInteger(app.id) &&
          typeof app.company === 'string' &&
          app.company.trim() !== '' &&
          typeof app.date === 'string' &&
          /^\d{4}-\d{2}-\d{2}$/.test(app.date) &&
          ['Applied', 'Interview', 'Offer', 'Rejected'].includes(app.status) &&
          !seenIds.has(app.id)

        if (isValid) seenIds.add(app.id)
        return isValid
      })

      if (validData.length !== importedData.length) {
        alert('Some records were invalid. Import cancelled.')
        return
      }

      setApplications(validData)
      alert('Applications imported successfully!')
    } catch {
      alert('Could not read the backup file.')
    }
  }

  reader.onerror = () => {
    alert('Could not read the backup file.')
  }

  reader.readAsText(file)
  event.target.value = ''
}
function clearAllData() {
  const confirmed = window.confirm(
    'Are you sure you want to delete all applications? This action cannot be undone.'
  )

  if (!confirmed) return

  setApplications([])
  alert('All application data has been cleared.')
}

  function editApplication(id) {
    const selectedApp = applications.find(app => app.id === id)

    if (!selectedApp) return

    setEditingId(id)
    setCompany(selectedApp.company ?? '')
    setJobTitle(selectedApp.jobTitle ?? '')
    setStatus(selectedApp.status ?? 'Applied')
    setDate(selectedApp.date ?? '')

    setInterviewDate(selectedApp.interviewDate ?? '')
    setInterviewTime(selectedApp.interviewTime ?? '')
    setInterviewRound(selectedApp.interviewRound ?? 'Technical')
    setInterviewMode(selectedApp.interviewMode ?? 'Online')
    setInterviewNotes(selectedApp.interviewNotes ?? '')

    setShowForm(true)
  }
  function viewApplication(app) {
  setSelectedApplication(app)
}

  function openAddForm() {
    resetForm()
    setShowForm(true)
  }

  const filteredApplications = applications.filter(app => {
    const companyName = String(app.company ?? '').toLowerCase()
    const jobTitleName = String(app.jobTitle ?? '').toLowerCase()
    const term = searchTerm.toLowerCase()

    const matchesSearch =
      companyName.includes(term) ||
      jobTitleName.includes(term)

    const matchesStatus =
      filterStatus === 'All' || app.status === filterStatus

    return matchesSearch && matchesStatus
  })

  const sortedApplications = [...filteredApplications].sort((a, b) => {
    const aTime = a.date ? new Date(`${a.date}T00:00:00`).getTime() : 0
    const bTime = b.date ? new Date(`${b.date}T00:00:00`).getTime() : 0

    const safeATime = Number.isNaN(aTime) ? 0 : aTime
    const safeBTime = Number.isNaN(bTime) ? 0 : bTime

    return sortOrder === 'newest'
      ? safeBTime - safeATime
      : safeATime - safeBTime
  })
  const companies = [
  ...new Set(
    applications.map(app => String(app.company ?? '').trim())
  )
].filter(Boolean).sort()

const filteredCompanies = companies.filter(company =>
  company.toLowerCase().includes(companySearch.toLowerCase())
)
  const today = new Date()
  const todayString = [
    today.getFullYear(),
    String(today.getMonth() + 1).padStart(2, '0'),
    String(today.getDate()).padStart(2, '0')
  ].join('-')

  const upcomingInterviews = applications
    .filter(app =>
      app.status === 'Interview' &&
      typeof app.interviewDate === 'string' &&
      /^\d{4}-\d{2}-\d{2}$/.test(app.interviewDate) &&
      app.interviewDate >= todayString
    )
    .sort((a, b) =>
      a.interviewDate.localeCompare(b.interviewDate) ||
      (a.interviewTime ?? '').localeCompare(b.interviewTime ?? '')
    )

  return (

    <div className="app">
      <aside className="sidebar">
        <h2>ApplyTrack.</h2>

        <nav>
          {['Dashboard', 'My Applications', 'Interviews', 'Companies', 'Settings'].map(page => (
            <button
              key={page}
              type="button"
              className={activePage === page ? 'active' : ''}
              aria-current={activePage === page ? 'page' : undefined}
              onClick={() => setActivePage(page)}
            >
              {page}
            </button>
          ))}
        </nav>
      </aside>

      <main className="main-content">
        <header>
          <div>
            <h1>{activePage}</h1>
            <p>
              {activePage === 'Dashboard'
                ? "Welcome back! Here's your application overview."
                : `${activePage} overview`}
            </p>
          </div>

          <button onClick={openAddForm}>
            + Add Application
          </button>
        </header>
{activePage === 'Dashboard' && (
  <>
    <section className="stats">
      <div className="stat-card">
        <p>Total Applications</p>
        <h2>{applications.length}</h2>
      </div>

      <div className="stat-card">
        <p>Interviews</p>
        <h2>
          {applications.filter(app => app.status === 'Interview').length}
        </h2>
      </div>

      <div className="stat-card">
        <p>Offers Received</p>
        <h2>
          {applications.filter(app => app.status === 'Offer').length}
        </h2>
      </div>

      <div className="stat-card">
        <p>Rejected</p>
        <h2>
          {applications.filter(app => app.status === 'Rejected').length}
        </h2>
      </div>
    </section>

    <section className="applications status-chart">
      <h2>Application Status Overview</h2>

      {['Applied', 'Interview', 'Offer', 'Rejected'].map(status => {
        const count = applications.filter(
          app => app.status === status
        ).length

        const percentage = applications.length
          ? (count / applications.length) * 100
          : 0

        return (
          <div className="chart-row" key={status}>
            <div className="chart-label">
              <span>{status}</span>
              <span>{count} ({percentage.toFixed(1)}%)</span>
            </div>

            <div className="chart-track">
              <div
                className={`chart-bar ${status.toLowerCase()}`}
                style={{ width: `${percentage}%` }}
              />
            </div>
          </div>
        )
      })}
    </section>
  </>
)}
        

        {(activePage === 'Dashboard' || activePage === 'Interviews') && (
        <section className="applications">
          <h2>Upcoming Interviews</h2>

          {upcomingInterviews.length === 0 ? (
            <p>No upcoming interviews scheduled.</p>
          ) : (
            <table>
              <thead>
                <tr>
                  <th>Company</th>
                  <th>Job Title</th>
                  <th>Interview Date</th>
                  <th>Time</th>
                  <th>Round</th>
                  <th>Mode</th>
                </tr>
              </thead>

              <tbody>
                {upcomingInterviews.map(app => (
                  <tr key={app.id}>
                    <td>{app.company}</td>
                    <td>{app.jobTitle}</td>
                    <td>{app.interviewDate}</td>
                    <td>{app.interviewTime || 'Not specified'}</td>
                    <td>{app.interviewRound || 'Not specified'}</td>
                    <td>{app.interviewMode || 'Not specified'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </section>
        )}

        {(activePage === 'Dashboard' || activePage === 'My Applications') && (
        <section className="applications">
          <h2>Recent Applications</h2>

          <div className="application-controls">
            <input
              type="search"
              placeholder="Search company or job title"
              value={searchTerm}
              onChange={e => setSearchTerm(e.target.value)}
            />

            <select
              value={filterStatus}
              onChange={e => setFilterStatus(e.target.value)}
              aria-label="Filter applications by status"
            >
              <option value="All">All Statuses</option>
              <option value="Applied">Applied</option>
              <option value="Interview">Interview</option>
              <option value="Offer">Offer</option>
              <option value="Rejected">Rejected</option>
            </select>

            <select
              value={sortOrder}
              onChange={e => setSortOrder(e.target.value)}
              aria-label="Sort applications by date"
            >
              <option value="newest">Newest first</option>
              <option value="oldest">Oldest first</option>
            </select>
          </div>

          {applications.length === 0 ? (
            <p>No applications yet. Click "Add Application" to get started.</p>
          ) : filteredApplications.length === 0 ? (
            <p>No applications match your search or filter.</p>
          ) : (
            <table>
              <thead>
                <tr>
                  <th>Company</th>
                  <th>Job Title</th>
                  <th>Date</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>

              <tbody>
                {sortedApplications.map(app => {
                  const safeStatus = String(app.status ?? 'Applied')

                  return (
                    <tr key={app.id}>
                      <td>{app.company}</td>
                      <td>{app.jobTitle}</td>
                      <td>{app.date}</td>
                      <td>
                        <span className={`status-badge ${safeStatus.toLowerCase()}`}>
                          {safeStatus}
                        </span>
                      </td>
                      <td>
                        <button
                          type="button"
                          className="edit-btn"
                          onClick={() => editApplication(app.id)}
                        >
                          Edit
                        </button>

                        <button
                          type="button"
                          className="delete-btn"
                          onClick={() => deleteApplication(app.id)}
                        >
                          Delete
                        </button>
                        <button
  type="button"
  className="view-btn"
  onClick={() => viewApplication(app)}
>
  View
</button>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          )}
        </section>
        )}
        {activePage === 'Companies' && (
          <section className="applications">
            <h2>Companies</h2>
            <p>
              Total Companies: <strong>{companies.length}</strong>
            </p>
            <div className="application-controls">
              <input
                type="search"
                placeholder="Search companies..."
                aria-label="Search companies"
                value={companySearch}
                onChange={e => setCompanySearch(e.target.value)}
              />
              {companySearch && (
  <button
    type="button"
    onClick={() => setCompanySearch('')}
  >
    Clear Search
  </button>
)}
            </div>

            {companies.length === 0 ? (
              <p>No companies added yet. Add your first application!</p>
            ) : filteredCompanies.length === 0 ? (
              <p>No matching companies found.</p>
            ) : (
              <table>
                <thead>
                  <tr>
                    <th>Company Name</th>
<th>Total Applications</th>
<th>Applied</th>
<th>Interview</th>
<th>Offer</th>
<th>Rejected</th>
                  </tr>
                </thead>

                <tbody>
                  {filteredCompanies.map(company => {
  const companyApplications = applications.filter(
    app => String(app.company ?? '').trim() === company
  )

  return (
    <tr key={company}>
      <td>
  <button
    type="button"
    className="company-name-btn"
    onClick={() => {
      setCompanySearch(company)
    }}
  >
    {company}
  </button>
</td>

      <td>{companyApplications.length}</td>

      <td>
        {companyApplications.filter(app => app.status === 'Applied').length}
      </td>

      <td>
        {companyApplications.filter(app => app.status === 'Interview').length}
      </td>

      <td>
        {companyApplications.filter(app => app.status === 'Offer').length}
      </td>

      <td>
        {companyApplications.filter(app => app.status === 'Rejected').length}
      </td>
    </tr>
  )
})}
                </tbody>
              </table>
            )}
          </section>
        )}

{activePage === 'Settings' && (
  <section className="applications">
    <h2>Settings</h2>

    <div className="settings-option">
      <h3>Data Backup</h3>
      <p>Download a backup of all your applications.</p>

      <button onClick={exportData}>
        Export Data
      </button>
    </div>
    <div className="settings-option">
  <h3>Restore Data</h3>
  <p>Restore your applications from a previous backup.</p>

  <input
    type="file"
    accept=".json,application/json"
    onChange={importData}
  />
</div>
<div className="settings-option">
  <h3>Clear Application Data</h3>
  <p>Remove all saved applications from ApplyTrack.</p>

  <button
    type="button"
    className="delete-btn"
    onClick={clearAllData}
  >
    Clear All Data
  </button>
</div>
  </section>
)}
        

        {showForm && (
          <div className="modal">
            <div className="form-container">
              <h2>
                {editingId === null ? 'Add New Application' : 'Edit Application'}
              </h2>

              <form onSubmit={addApplication}>
                {formError && (
                <p className="form-error">
                    {formError}
                    </p>
                   )}
                <label>Company Name</label>
                <input
                  type="text"
                  placeholder="e.g. Google"
                  value={company}
                  onChange={e => {
                  setCompany(e.target.value)
                   setFormError('')
                  }}
                  required
                />
                  <label>Job Title (Optional)</label>
                  <input
                   type="text"
                   placeholder="e.g. Software Engineer Intern"
                   value={jobTitle}
                   onChange={e => setJobTitle(e.target.value)}
                />

               

                <label>Application Date</label>
                <input
                  type="date"
                  value={date}
                  onChange={e => {
                  setDate(e.target.value)
                  setFormError('')
                 }}
                  required
                />

                <label>Application Status</label>
                <select
                  value={status}
                  onChange={e => {
                    setStatus(e.target.value)
                    setFormError('')
                  }}
                >
                  <option value="Applied">Applied</option>
                  <option value="Interview">Interview</option>
                  <option value="Offer">Offer</option>
                  <option value="Rejected">Rejected</option>
                </select>

                <label>Interview Date</label>
                <input
                  type="date"
                  value={interviewDate}
                  onChange={e => {
                    setInterviewDate(e.target.value)
                    setFormError('')
                  }}
                />

                <label>Interview Time</label>
                <input
                  type="time"
                  value={interviewTime}
                  onChange={e => setInterviewTime(e.target.value)}
                />

                <label>Interview Round</label>
                <select
                  value={interviewRound}
                  onChange={e => setInterviewRound(e.target.value)}
                >
                  <option value="Technical">Technical</option>
                  <option value="HR">HR</option>
                  <option value="Managerial">Managerial</option>
                  <option value="Other">Other</option>
                </select>

                <label>Interview Mode</label>
                <select
                  value={interviewMode}
                  onChange={e => setInterviewMode(e.target.value)}
                >
                  <option value="Online">Online</option>
                  <option value="Offline">Offline</option>
                </select>

                <label>Interview Notes</label>
                <textarea
                  placeholder="Add interview preparation notes..."
                  value={interviewNotes}
                  onChange={e => setInterviewNotes(e.target.value)}
                />

                <div className="form-buttons">
                  <button type="submit">
                    {editingId === null ? 'Save Application' : 'Update Application'}
                  </button>

                  <button
                    type="button"
                    className="cancel-btn"
                    onClick={closeForm}
                  >
                    Cancel
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
        {selectedApplication && (
  <div className="modal">
    <div className="form-container">
      <h2>Application Details</h2>

<div className="details-section">
  <h3>Basic Information</h3>

  <p><strong>Company:</strong> {selectedApplication.company}</p>
  <p><strong>Job Title:</strong> {selectedApplication.jobTitle || 'Not specified'}</p>
  <p><strong>Application Date:</strong> {selectedApplication.date}</p>
  <p>
    <strong>Status:</strong>{' '}
    <span className={`status-badge ${String(selectedApplication.status || 'Applied').toLowerCase()}`}>
      {selectedApplication.status || 'Applied'}
    </span>
  </p>
</div>

<div className="details-section">
  <h3>Interview Information</h3>

  <p><strong>Interview Date:</strong> {selectedApplication.interviewDate || 'Not scheduled'}</p>
  <p><strong>Interview Time:</strong> {selectedApplication.interviewTime || 'Not specified'}</p>
  <p><strong>Interview Round:</strong> {selectedApplication.interviewRound || 'Not specified'}</p>
  <p><strong>Interview Mode:</strong> {selectedApplication.interviewMode || 'Not specified'}</p>
  <p><strong>Interview Notes:</strong> {selectedApplication.interviewNotes || 'No notes'}</p>
</div>

      <div className="form-buttons">
        <button
          type="button"
          className="cancel-btn"
          onClick={() => setSelectedApplication(null)}
        >
          Close
        </button>
      </div>
    </div>
  </div>
)}
      </main>
    </div>
  )
}

export default App
