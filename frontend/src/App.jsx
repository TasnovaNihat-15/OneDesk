import { Navigate, Route, Routes } from 'react-router-dom'
import LandingPage from './pages/LandingPage.jsx'
import LoginPage from './pages/LoginPage.jsx'
import StudentDashboard from './pages/student/StudentDashboard.jsx'
import MyRequests from './pages/student/MyRequests.jsx'
import ActionRequired from './pages/student/ActionRequired.jsx'
import ApplyDocument from './pages/student/ApplyDocument.jsx'
import Notices from './pages/student/Notices.jsx'
import Profile from './pages/student/Profile.jsx'
import RequestDetails from './pages/student/RequestDetails.jsx'
import DocumentEditRequest from './pages/student/DocumentEditRequest.jsx'
import ProtectedStudentRoute from './components/student/ProtectedStudentRoute.jsx'

// Staff imports
import StaffDashboard from './pages/staff/StaffDashboard.jsx'
import ProtectedStaffRoute from './components/staff/ProtectedStaffRoute.jsx'
import CertificateQueue from './pages/staff/CertificateQueue.jsx'
import CertificateReview from './pages/staff/CertificateReview.jsx'
import TranscriptVerification from './pages/staff/TranscriptVerification.jsx'
import TranscriptVerificationReview from './pages/staff/TranscriptVerificationReview.jsx'
import GradeSheetRequests from './pages/staff/GradeSheetRequests.jsx'
import GradeSheetReview from './pages/staff/GradeSheetReview.jsx'

import DocumentInstructions from './pages/student/documents/DocumentInstructions.jsx'
import ClearanceRequired from './pages/student/documents/ClearanceRequired.jsx'
import ClearanceApplication from './pages/student/documents/ClearanceApplication.jsx'
import StudentClearanceDetails from './pages/student/StudentClearanceDetails.jsx'
import ClearanceActionHistory from './pages/staff/clearance/ClearanceActionHistory.jsx'
import ClearanceActionRequired from './pages/staff/clearance/ClearanceActionRequired.jsx'
import DocumentForm from './pages/student/documents/DocumentForm.jsx'

import ApplicationVerificationDashboard from './pages/staff/applicationVerification/ApplicationVerificationDashboard.jsx'
import ApplicationVerificationRequestList from './pages/staff/applicationVerification/ApplicationVerificationRequestList.jsx'
import ApplicationVerificationRequest from './pages/staff/applicationVerification/ApplicationVerificationRequest.jsx'
import ApplicationVerificationProfile from './pages/staff/applicationVerification/ApplicationVerificationProfile.jsx'

import DocumentGenerationDashboard from './pages/staff/documentGenerator/DocumentGenerationDashboard.jsx'
import DocumentGenerationRequest from './pages/staff/documentGenerator/DocumentGenerationRequest.jsx'
import DocumentGenerationProfile from './pages/staff/documentGenerator/DocumentGenerationProfile.jsx'

import DocumentVerificationDashboard from './pages/staff/documentVerification/DocumentVerificationDashboard.jsx'
import DocumentVerificationRequest from './pages/staff/documentVerification/DocumentVerificationRequest.jsx'
import DocumentVerificationProfile from './pages/staff/documentVerification/DocumentVerificationProfile.jsx'
import DocumentSigningDashboard from './pages/staff/documentVerification/DocumentSigningDashboard.jsx'
import DocumentSigningRequest from './pages/staff/documentVerification/DocumentSigningRequest.jsx'
import DocumentSigningProfile from './pages/staff/documentVerification/DocumentSigningProfile.jsx'

import DocumentDeliveryDashboard from './pages/staff/documentDelivery/DocumentDeliveryDashboard.jsx'
import DocumentDeliveryRequest from './pages/staff/documentDelivery/DocumentDeliveryRequest.jsx'
import CollectedDocuments from './pages/staff/documentDelivery/CollectedDocuments.jsx'
import DocumentDeliveryProfile from './pages/staff/documentDelivery/DocumentDeliveryProfile.jsx'

import StaffNotices from './pages/staff/StaffNotices.jsx'

import ClearanceDashboard from './pages/staff/clearance/ClearanceDashboard.jsx'
import ClearanceApplications from './pages/staff/clearance/ClearanceApplications.jsx'
import ClearanceRequestDetails from './pages/staff/clearance/ClearanceRequestDetails.jsx'
import ClearanceProfile from './pages/staff/clearance/ClearanceProfile.jsx'
import ClearanceNotices from './pages/staff/clearance/ClearanceNotices.jsx'

import SuperAdminDashboard from './pages/staff/superAdmin/SuperAdminDashboard.jsx'
import SuperAdminRequestList from './pages/staff/superAdmin/SuperAdminRequestList.jsx'
import SuperAdminRequestDetails from './pages/staff/superAdmin/SuperAdminRequestDetails.jsx'
import SuperAdminProfile from './pages/staff/superAdmin/SuperAdminProfile.jsx'
import SuperAdminNotices from './pages/staff/superAdmin/SuperAdminNotices.jsx'
import SuperAdminStudents from './pages/staff/superAdmin/SuperAdminStudents.jsx'
import SuperAdminStudentForm from './pages/staff/superAdmin/SuperAdminStudentForm.jsx'
import SuperAdminStudentBulk from './pages/staff/superAdmin/SuperAdminStudentBulk.jsx'
import SuperAdminStudentDetail from './pages/staff/superAdmin/SuperAdminStudentDetail.jsx'
import SuperAdminResultEntry from './pages/staff/superAdmin/SuperAdminResultEntry.jsx'
import SuperAdminStaff from './pages/staff/superAdmin/SuperAdminStaff.jsx'
import SuperAdminStaffForm from './pages/staff/superAdmin/SuperAdminStaffForm.jsx'
import SuperAdminResultBulk from './pages/staff/superAdmin/SuperAdminResultBulk.jsx'

import DeptHeadDashboard from './pages/staff/deptHead/DeptHeadDashboard.jsx'
import DeptHeadRequestList from './pages/staff/deptHead/DeptHeadRequestList.jsx'
import DeptHeadRequestDetails from './pages/staff/deptHead/DeptHeadRequestDetails.jsx'
import DeptHeadProfile from './pages/staff/deptHead/DeptHeadProfile.jsx'

import StaffHistory from './pages/staff/StaffHistory.jsx'
import { CLEARANCE_ROLES } from './services/clearanceConfig.js'

function StudentRoute({ children }) {
  return (
    <ProtectedStudentRoute>
      {children}
    </ProtectedStudentRoute>
  )
}

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<LandingPage />} />
      <Route path="/login" element={<LoginPage />} />

      <Route
        path="/student/dashboard"
        element={
          <StudentRoute>
            <StudentDashboard />
          </StudentRoute>
        }
      />

      <Route
        path="/student/requests"
        element={
          <StudentRoute>
            <MyRequests />
          </StudentRoute>
        }
      />

      <Route
        path="/student/action-required"
        element={
          <StudentRoute>
            <ActionRequired />
          </StudentRoute>
        }
      />

      <Route
        path="/student/requests/:requestId"
        element={
          <StudentRoute>
            <RequestDetails />
          </StudentRoute>
        }
      />

      <Route
        path="/student/edit-request/:requestId"
        element={
          <StudentRoute>
            <DocumentEditRequest />
          </StudentRoute>
        }
      />

      <Route
        path="/student/apply"
        element={
          <StudentRoute>
            <ApplyDocument />
          </StudentRoute>
        }
      />

      <Route
        path="/student/apply/certificate"
        element={
          <StudentRoute>
            <ClearanceRequired />
          </StudentRoute>
        }
      />

      <Route
        path="/student/apply/certificate/form"
        element={
          <StudentRoute>
            <DocumentForm type="certificate" />
          </StudentRoute>
        }
      />

      <Route
        path="/student/apply/transcript"
        element={
          <StudentRoute>
            <DocumentInstructions type="transcript" />
          </StudentRoute>
        }
      />

      <Route
        path="/student/apply/transcript/form"
        element={
          <StudentRoute>
            <DocumentForm type="transcript" />
          </StudentRoute>
        }
      />

      <Route
        path="/student/apply/grade-sheet"
        element={
          <StudentRoute>
            <DocumentInstructions type="grade-sheet" />
          </StudentRoute>
        }
      />

      <Route
        path="/student/apply/grade-sheet/form"
        element={
          <StudentRoute>
            <DocumentForm type="grade-sheet" />
          </StudentRoute>
        }
      />

      <Route
        path="/student/apply/clearance"
        element={
          <StudentRoute>
            <ClearanceApplication />
          </StudentRoute>
        }
      />

      <Route
        path="/student/requests/clearance/:id"
        element={
          <StudentRoute>
            <StudentClearanceDetails />
          </StudentRoute>
        }
      />

      <Route
        path="/student/notices"
        element={
          <StudentRoute>
            <Notices />
          </StudentRoute>
        }
      />

      <Route
        path="/student/profile"
        element={
          <StudentRoute>
            <Profile />
          </StudentRoute>
        }
      />

      {/* General staff notices (any authenticated staff role) */}
      <Route
        path="/staff/notices"
        element={
          <ProtectedStaffRoute>
            <StaffNotices />
          </ProtectedStaffRoute>
        }
      />

      {/* Super Administrator Portal */}
      <Route
        path="/staff/super-admin/dashboard"
        element={
          <ProtectedStaffRoute allowedRoles={['super-admin']}>
            <SuperAdminDashboard />
          </ProtectedStaffRoute>
        }
      />

      <Route
        path="/staff/super-admin/clearance"
        element={
          <ProtectedStaffRoute allowedRoles={['super-admin']}>
            <SuperAdminRequestList documentType="Clearance" />
          </ProtectedStaffRoute>
        }
      />

      <Route
        path="/staff/super-admin/transcripts"
        element={
          <ProtectedStaffRoute allowedRoles={['super-admin']}>
            <SuperAdminRequestList documentType="Transcript" />
          </ProtectedStaffRoute>
        }
      />

      <Route
        path="/staff/super-admin/certificates"
        element={
          <ProtectedStaffRoute allowedRoles={['super-admin']}>
            <SuperAdminRequestList documentType="Certificate" />
          </ProtectedStaffRoute>
        }
      />

      <Route
        path="/staff/super-admin/grade-sheets"
        element={
          <ProtectedStaffRoute allowedRoles={['super-admin']}>
            <SuperAdminRequestList documentType="Grade Sheet" />
          </ProtectedStaffRoute>
        }
      />

      <Route
        path="/staff/super-admin/requests/:kind/:id"
        element={
          <ProtectedStaffRoute allowedRoles={['super-admin']}>
            <SuperAdminRequestDetails />
          </ProtectedStaffRoute>
        }
      />

      <Route
        path="/staff/super-admin/students"
        element={
          <ProtectedStaffRoute allowedRoles={['super-admin']}>
            <SuperAdminStudents />
          </ProtectedStaffRoute>
        }
      />

      <Route
        path="/staff/super-admin/students/new"
        element={
          <ProtectedStaffRoute allowedRoles={['super-admin']}>
            <SuperAdminStudentForm />
          </ProtectedStaffRoute>
        }
      />

      <Route
        path="/staff/super-admin/students/:studentId/edit"
        element={
          <ProtectedStaffRoute allowedRoles={['super-admin']}>
            <SuperAdminStudentForm />
          </ProtectedStaffRoute>
        }
      />

      <Route
        path="/staff/super-admin/students/bulk"
        element={
          <ProtectedStaffRoute allowedRoles={['super-admin']}>
            <SuperAdminStudentBulk />
          </ProtectedStaffRoute>
        }
      />

      <Route
        path="/staff/super-admin/students/:studentId"
        element={
          <ProtectedStaffRoute allowedRoles={['super-admin']}>
            <SuperAdminStudentDetail />
          </ProtectedStaffRoute>
        }
      />

      <Route
        path="/staff/super-admin/results/entry"
        element={
          <ProtectedStaffRoute allowedRoles={['super-admin']}>
            <SuperAdminResultEntry />
          </ProtectedStaffRoute>
        }
      />

      <Route
        path="/staff/super-admin/results/bulk"
        element={
          <ProtectedStaffRoute allowedRoles={['super-admin']}>
            <SuperAdminResultBulk />
          </ProtectedStaffRoute>
        }
      />

      <Route
        path="/staff/super-admin/staff"
        element={
          <ProtectedStaffRoute allowedRoles={['super-admin']}>
            <SuperAdminStaff />
          </ProtectedStaffRoute>
        }
      />

      <Route
        path="/staff/super-admin/staff/new"
        element={
          <ProtectedStaffRoute allowedRoles={['super-admin']}>
            <SuperAdminStaffForm />
          </ProtectedStaffRoute>
        }
      />

      <Route
        path="/staff/super-admin/staff/:staffId/edit"
        element={
          <ProtectedStaffRoute allowedRoles={['super-admin']}>
            <SuperAdminStaffForm />
          </ProtectedStaffRoute>
        }
      />

      <Route
        path="/staff/super-admin/notices"
        element={
          <ProtectedStaffRoute allowedRoles={['super-admin']}>
            <SuperAdminNotices />
          </ProtectedStaffRoute>
        }
      />

      <Route
        path="/staff/super-admin/profile"
        element={
          <ProtectedStaffRoute allowedRoles={['super-admin']}>
            <SuperAdminProfile />
          </ProtectedStaffRoute>
        }
      />

      {/* Application Verification Desk */}
      <Route
        path="/staff/application-verification/dashboard"
        element={
          <ProtectedStaffRoute allowedRoles={['intake']}>
            <ApplicationVerificationDashboard />
          </ProtectedStaffRoute>
        }
      />

      <Route
        path="/staff/application-verification/clearance"
        element={
          <ProtectedStaffRoute allowedRoles={['intake']}>
            <ApplicationVerificationRequestList documentType="Clearance" />
          </ProtectedStaffRoute>
        }
      />

      <Route
        path="/staff/application-verification/transcripts"
        element={
          <ProtectedStaffRoute allowedRoles={['intake']}>
            <ApplicationVerificationRequestList documentType="Transcript" />
          </ProtectedStaffRoute>
        }
      />

      <Route
        path="/staff/application-verification/certificates"
        element={
          <ProtectedStaffRoute allowedRoles={['intake']}>
            <ApplicationVerificationRequestList documentType="Certificate" />
          </ProtectedStaffRoute>
        }
      />

      <Route
        path="/staff/application-verification/grade-sheets"
        element={
          <ProtectedStaffRoute allowedRoles={['intake']}>
            <ApplicationVerificationRequestList documentType="Grade Sheet" />
          </ProtectedStaffRoute>
        }
      />

      <Route
        path="/staff/application-verification/profile"
        element={
          <ProtectedStaffRoute allowedRoles={['intake']}>
            <ApplicationVerificationProfile />
          </ProtectedStaffRoute>
        }
      />

      <Route
        path="/staff/application-verification/:requestId"
        element={
          <ProtectedStaffRoute allowedRoles={['intake']}>
            <ApplicationVerificationRequest />
          </ProtectedStaffRoute>
        }
      />

      {/* Clearance Administration Portal */}
      <Route
        path="/staff/clearance/dashboard"
        element={
          <ProtectedStaffRoute allowedRoles={CLEARANCE_ROLES}>
            <ClearanceDashboard />
          </ProtectedStaffRoute>
        }
      />

      <Route
        path="/staff/clearance/applications"
        element={
          <ProtectedStaffRoute allowedRoles={CLEARANCE_ROLES}>
            <ClearanceApplications />
          </ProtectedStaffRoute>
        }
      />

      <Route
        path="/staff/clearance/applications/:requestId"
        element={
          <ProtectedStaffRoute allowedRoles={CLEARANCE_ROLES}>
            <ClearanceRequestDetails />
          </ProtectedStaffRoute>
        }
      />

      <Route
        path="/staff/clearance/action-required"
        element={
          <ProtectedStaffRoute allowedRoles={CLEARANCE_ROLES}>
            <ClearanceActionRequired />
          </ProtectedStaffRoute>
        }
      />

      <Route
        path="/staff/clearance/history"
        element={
          <ProtectedStaffRoute allowedRoles={CLEARANCE_ROLES}>
            <ClearanceActionHistory />
          </ProtectedStaffRoute>
        }
      />

      <Route
        path="/staff/clearance/notices"
        element={
          <ProtectedStaffRoute allowedRoles={CLEARANCE_ROLES}>
            <ClearanceNotices />
          </ProtectedStaffRoute>
        }
      />

      <Route
        path="/staff/clearance/profile"
        element={
          <ProtectedStaffRoute allowedRoles={CLEARANCE_ROLES}>
            <ClearanceProfile />
          </ProtectedStaffRoute>
        }
      />

      {/* Department Head Portal */}
      <Route
        path="/staff/dept-head/dashboard"
        element={
          <ProtectedStaffRoute allowedRoles={['dept-head']}>
            <DeptHeadDashboard />
          </ProtectedStaffRoute>
        }
      />

      <Route
        path="/staff/dept-head/clearance"
        element={
          <ProtectedStaffRoute allowedRoles={['dept-head']}>
            <ClearanceApplications />
          </ProtectedStaffRoute>
        }
      />

      <Route
        path="/staff/dept-head/clearance/:requestId"
        element={
          <ProtectedStaffRoute allowedRoles={['dept-head']}>
            <ClearanceRequestDetails />
          </ProtectedStaffRoute>
        }
      />

      <Route
        path="/staff/dept-head/transcripts"
        element={
          <ProtectedStaffRoute allowedRoles={['dept-head']}>
            <DeptHeadRequestList documentType="Transcript" />
          </ProtectedStaffRoute>
        }
      />

      <Route
        path="/staff/dept-head/certificates"
        element={
          <ProtectedStaffRoute allowedRoles={['dept-head']}>
            <DeptHeadRequestList documentType="Certificate" />
          </ProtectedStaffRoute>
        }
      />

      <Route
        path="/staff/dept-head/grade-sheets"
        element={
          <ProtectedStaffRoute allowedRoles={['dept-head']}>
            <DeptHeadRequestList documentType="Grade Sheet" />
          </ProtectedStaffRoute>
        }
      />

      <Route
        path="/staff/dept-head/requests/:requestId"
        element={
          <ProtectedStaffRoute allowedRoles={['dept-head']}>
            <DeptHeadRequestDetails />
          </ProtectedStaffRoute>
        }
      />

      <Route
        path="/staff/dept-head/profile"
        element={
          <ProtectedStaffRoute allowedRoles={['dept-head']}>
            <DeptHeadProfile />
          </ProtectedStaffRoute>
        }
      />

      {/* Staff Portal (legacy officer/authority/registrar flow) */}
      <Route
        path="/staff/dashboard"
        element={
          <ProtectedStaffRoute>
            <StaffDashboard />
          </ProtectedStaffRoute>
        }
      />

      <Route
        path="/staff/certificates"
        element={
          <ProtectedStaffRoute allowedRoles={['officer']}>
            <CertificateQueue />
          </ProtectedStaffRoute>
        }
      />

      <Route
        path="/staff/certificates/:requestId"
        element={
          <ProtectedStaffRoute allowedRoles={['officer']}>
            <CertificateReview />
          </ProtectedStaffRoute>
        }
      />

      <Route
        path="/staff/transcripts/verification"
        element={
          <ProtectedStaffRoute allowedRoles={['authority']}>
            <TranscriptVerification />
          </ProtectedStaffRoute>
        }
      />

      <Route
        path="/staff/transcripts/verification/:requestId"
        element={
          <ProtectedStaffRoute allowedRoles={['authority']}>
            <TranscriptVerificationReview />
          </ProtectedStaffRoute>
        }
      />

      <Route
        path="/staff/grade-sheets"
        element={
          <ProtectedStaffRoute allowedRoles={['registrar']}>
            <GradeSheetRequests />
          </ProtectedStaffRoute>
        }
      />

      <Route
        path="/staff/grade-sheets/:requestId"
        element={
          <ProtectedStaffRoute allowedRoles={['registrar']}>
            <GradeSheetReview />
          </ProtectedStaffRoute>
        }
      />

      {/* Document Generation */}
      <Route
        path="/staff/document-generation"
        element={
          <ProtectedStaffRoute allowedRoles={['generator']}>
            <DocumentGenerationDashboard />
          </ProtectedStaffRoute>
        }
      />

      <Route
        path="/staff/document-generation/:requestId"
        element={
          <ProtectedStaffRoute allowedRoles={['generator']}>
            <DocumentGenerationRequest />
          </ProtectedStaffRoute>
        }
      />

      <Route
        path="/staff/document-generation/transcripts"
        element={
          <ProtectedStaffRoute allowedRoles={['generator']}>
            <DocumentGenerationDashboard documentType="TRANSCRIPT" />
          </ProtectedStaffRoute>
        }
      />

      <Route
        path="/staff/document-generation/certificates"
        element={
          <ProtectedStaffRoute allowedRoles={['generator']}>
            <DocumentGenerationDashboard documentType="CERTIFICATE" />
          </ProtectedStaffRoute>
        }
      />

      <Route
        path="/staff/document-generation/grade-sheets"
        element={
          <ProtectedStaffRoute allowedRoles={['generator']}>
            <DocumentGenerationDashboard documentType="GRADE_SHEET" />
          </ProtectedStaffRoute>
        }
      />

      <Route
        path="/staff/document-generation/profile"
        element={
          <ProtectedStaffRoute allowedRoles={['generator']}>
            <DocumentGenerationProfile />
          </ProtectedStaffRoute>
        }
      />

      {/* Document Verification */}
      <Route
        path="/staff/document-verification/dashboard"
        element={
          <ProtectedStaffRoute allowedRoles={['verifier']}>
            <DocumentVerificationDashboard />
          </ProtectedStaffRoute>
        }
      />

      <Route
        path="/staff/document-verification/transcripts"
        element={
          <ProtectedStaffRoute allowedRoles={['verifier']}>
            <DocumentVerificationDashboard documentType="TRANSCRIPT" />
          </ProtectedStaffRoute>
        }
      />

      <Route
        path="/staff/document-verification/certificates"
        element={
          <ProtectedStaffRoute allowedRoles={['verifier']}>
            <DocumentVerificationDashboard documentType="CERTIFICATE" />
          </ProtectedStaffRoute>
        }
      />

      <Route
        path="/staff/document-verification/grade-sheets"
        element={
          <ProtectedStaffRoute allowedRoles={['verifier']}>
            <DocumentVerificationDashboard documentType="GRADE_SHEET" />
          </ProtectedStaffRoute>
        }
      />

      <Route
        path="/staff/document-verification/:requestId"
        element={
          <ProtectedStaffRoute allowedRoles={['verifier']}>
            <DocumentVerificationRequest />
          </ProtectedStaffRoute>
        }
      />

      <Route
        path="/staff/document-verification/profile"
        element={
          <ProtectedStaffRoute allowedRoles={['verifier']}>
            <DocumentVerificationProfile />
          </ProtectedStaffRoute>
        }
      />

      {/* Document Signing / Authorization */}
      <Route
        path="/staff/document-signing"
        element={
          <ProtectedStaffRoute allowedRoles={['signing']}>
            <DocumentSigningDashboard />
          </ProtectedStaffRoute>
        }
      />

      <Route
        path="/staff/document-signing/:requestId"
        element={
          <ProtectedStaffRoute allowedRoles={['signing']}>
            <DocumentSigningRequest />
          </ProtectedStaffRoute>
        }
      />

      <Route
        path="/staff/document-signing/transcripts"
        element={
          <ProtectedStaffRoute allowedRoles={['signing']}>
            <DocumentSigningDashboard documentType="TRANSCRIPT" />
          </ProtectedStaffRoute>
        }
      />

      <Route
        path="/staff/document-signing/certificates"
        element={
          <ProtectedStaffRoute allowedRoles={['signing']}>
            <DocumentSigningDashboard documentType="CERTIFICATE" />
          </ProtectedStaffRoute>
        }
      />

      <Route
        path="/staff/document-signing/grade-sheets"
        element={
          <ProtectedStaffRoute allowedRoles={['signing']}>
            <DocumentSigningDashboard documentType="GRADE_SHEET" />
          </ProtectedStaffRoute>
        }
      />

      <Route
        path="/staff/document-signing/profile"
        element={
          <ProtectedStaffRoute allowedRoles={['signing']}>
            <DocumentSigningProfile />
          </ProtectedStaffRoute>
        }
      />

      {/* Delivery & Collection */}
      <Route
        path="/staff/document-delivery"
        element={
          <ProtectedStaffRoute allowedRoles={['delivery']}>
            <DocumentDeliveryDashboard />
          </ProtectedStaffRoute>
        }
      />

      <Route
        path="/staff/document-delivery/:requestId"
        element={
          <ProtectedStaffRoute allowedRoles={['delivery']}>
            <DocumentDeliveryRequest />
          </ProtectedStaffRoute>
        }
      />

      <Route
        path="/staff/document-delivery/transcripts"
        element={
          <ProtectedStaffRoute allowedRoles={['delivery']}>
            <DocumentDeliveryDashboard documentType="TRANSCRIPT" />
          </ProtectedStaffRoute>
        }
      />

      <Route
        path="/staff/document-delivery/certificates"
        element={
          <ProtectedStaffRoute allowedRoles={['delivery']}>
            <DocumentDeliveryDashboard documentType="CERTIFICATE" />
          </ProtectedStaffRoute>
        }
      />

      <Route
        path="/staff/document-delivery/grade-sheets"
        element={
          <ProtectedStaffRoute allowedRoles={['delivery']}>
            <DocumentDeliveryDashboard documentType="GRADE_SHEET" />
          </ProtectedStaffRoute>
        }
      />

      <Route
        path="/staff/document-delivery/collected"
        element={
          <ProtectedStaffRoute allowedRoles={['delivery']}>
            <CollectedDocuments />
          </ProtectedStaffRoute>
        }
      />

      <Route
        path="/staff/document-delivery/profile"
        element={
          <ProtectedStaffRoute allowedRoles={['delivery']}>
            <DocumentDeliveryProfile />
          </ProtectedStaffRoute>
        }
      />

      {/* Staff history: processed and waiting-on-student lists */}
      <Route
        path="/staff/application-verification/history"
        element={
          <ProtectedStaffRoute allowedRoles={['intake']}>
            <StaffHistory
              eyebrow="Application Verification Desk"
              title="History"
              detailBase="/staff/application-verification"
            />
          </ProtectedStaffRoute>
        }
      />

      <Route
        path="/staff/dept-head/history"
        element={
          <ProtectedStaffRoute allowedRoles={['dept-head']}>
            <StaffHistory
              eyebrow="Department Head"
              title="History"
              detailBase="/staff/dept-head/requests"
            />
          </ProtectedStaffRoute>
        }
      />

      <Route
        path="/staff/document-generation/history"
        element={
          <ProtectedStaffRoute allowedRoles={['generator']}>
            <StaffHistory
              eyebrow="Document Generation"
              title="History"
              detailBase="/staff/document-generation"
            />
          </ProtectedStaffRoute>
        }
      />

      <Route
        path="/staff/document-verification/history"
        element={
          <ProtectedStaffRoute allowedRoles={['verifier']}>
            <StaffHistory
              eyebrow="Document Verification"
              title="History"
              detailBase="/staff/document-verification"
            />
          </ProtectedStaffRoute>
        }
      />

      <Route
        path="/staff/document-signing/history"
        element={
          <ProtectedStaffRoute allowedRoles={['signing']}>
            <StaffHistory
              eyebrow="Document Signing"
              title="History"
              detailBase="/staff/document-signing"
            />
          </ProtectedStaffRoute>
        }
      />

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}