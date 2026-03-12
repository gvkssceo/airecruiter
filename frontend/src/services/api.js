/**
 * API client for AI Recruiter backend.
 * Uses Vite proxy: /api -> http://127.0.0.1:8000
 */

import axios from 'axios';

const API_BASE = '/api';

/**
 * Analyze a single resume (legacy).
 * @param {File} resumeFile - PDF or DOCX file
 * @param {string} jobDescription - Job description text
 * @returns {Promise<Object>} ATS analysis result
 */
export async function analyzeResume(resumeFile, jobDescription) {
  const formData = new FormData();
  formData.append('resume_file', resumeFile);
  formData.append('job_description', jobDescription);

  const { data } = await axios.post(`${API_BASE}/analyze-resume`, formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
    timeout: 60000,
  });
  return data;
}

/**
 * Analyze multiple resumes against job description.
 * @param {File[]} resumeFiles - Array of PDF or DOCX files
 * @param {string} jobDescription - Job description text
 * @returns {Promise<{ results: Array<{ filename: string, result: Object }> }>}
 */
export async function analyzeResumes(resumeFiles, jobDescription) {
  const formData = new FormData();
  formData.append('job_description', jobDescription);
  for (const file of resumeFiles) {
    formData.append('resume_files', file);
  }

  const { data } = await axios.post(`${API_BASE}/analyze-resume-batch`, formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
    timeout: Math.max(60000, resumeFiles.length * 30000), // allow more time for batch
  });
  return data;
}
