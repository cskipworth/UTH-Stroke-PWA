import { normalizePoints, numericPoints, sumNumericPoints } from './src/exam-scoring.mjs';

const carousel = document.getElementById('examSlides');
const slides = document.querySelectorAll('.slide');
const buttons = document.querySelectorAll('.option-btn');
const debugInfo = document.getElementById('debug-info');
const totalScoreDisplay = document.querySelectorAll('.total-score');

let totalScore = 0; 
// Map of scores per question so each slide's points are retained and updatable
const quizScores = {};

// Store current exam name for answer tracking
let currentExamName = '';

// LocalStorage keys for exam answers
const EXAM_ANSWERS_KEY = 'examAnswers';
const EXAM_HISTORY_KEY = 'examHistory';

function escapeHTML(value) {
    return String(value ?? '').replace(/[&<>"']/g, (character) => ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#39;'
    })[character]);
}

/**
 * Detect current exam name from page URL
 * @returns {string} The exam name (e.g., "SPA-NIHSS", "SPA-CN", "SPA-Post-NIHSS", "SPA-SQ")
 */
function detectCurrentExamName() {
  const url = window.location.pathname.toLowerCase();
  
  if (url.includes('nihss')) {
    return 'SPA-NIHSS';
  } else if (url.includes('cn') && url.includes('spanish')) {
    return 'SPA-CN';
  } else if (url.includes('post-nihss')) {
    return 'SPA-Post-NIHSS';
  } else if (url.includes('sq')) {
    return 'SPA-SQ';
  }
  
  return ''; // Unknown exam
}

/**
 * Generate a unique examID for tracking completed exams
 * @returns {string} Unique exam ID with timestamp and random component
 */
function generateExamID() {
    return `exam_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
}

/**
 * Save answer to localStorage with data-points and button text
 * @param {string} questionId - The question ID (data-question-id)
 * @param {number|string} points - The data-points value, including "UN" for untestable
 * @param {string} answerText - The text content of the selected button
 * @param {string} examName - The name of the current exam (optional, uses global if available)
 * @param {string} unReasonText - The explanation text for UN (Untestable) selections (optional)
 */
function saveAnswerToStorage(questionId, points, answerText, examName = currentExamName, unReasonText = null) {
    try {
        let answers = JSON.parse(localStorage.getItem(EXAM_ANSWERS_KEY)) || {};
        // Preserve existing UN reason text when updating an answer
        const existingUnText = answers[questionId] ? answers[questionId]['un-reason-text'] : null;
        answers[questionId] = {
            points: points,
            text: answerText,
            timestamp: new Date().toISOString(),
            exam: examName
        };
        // Add UN reason text if provided, otherwise preserve existing
        if (unReasonText !== null) {
            answers[questionId]['un-reason-text'] = unReasonText;
        } else if (existingUnText) {
            answers[questionId]['un-reason-text'] = existingUnText;
        }

        const orderedAnswers = sortAnswerObjectForStorage(answers);
        localStorage.setItem(EXAM_ANSWERS_KEY, JSON.stringify(orderedAnswers));
    } catch (e) {
        console.error('Failed to save answer to localStorage:', e);
    }
}

/**
 * Retrieve all saved answers from localStorage
 * @returns {Object} Object with questionId as key and {points, text, timestamp} as value
 */
function getAnswersFromStorage() {
    try {
        const answers = JSON.parse(localStorage.getItem(EXAM_ANSWERS_KEY)) || {};
        return sortAnswerObjectForStorage(answers);
    } catch (e) {
        console.error('Failed to retrieve answers from localStorage:', e);
        return {};
    }
}

/**
 * Save completed exam to history with examID
 * @param {string} examName - Name/type of the exam (e.g., "SPA-NIHSS", "SPA-SQ")
 * @returns {string} The examID assigned to this completed exam
 */
function saveExamToHistory(examName) {
    try {
        const examID = generateExamID();
        const answers = getAnswersFromStorage();
        
        // Calculate total score
        const totalPoints = sumNumericPoints(Object.values(answers).map(answer => answer.points));
        
        // Create exam record
        const examRecord = {
            examID: examID,
            examName: examName,
            completedAt: new Date().toISOString(),
            totalScore: totalPoints,
            answers: answers
        };
        
        // Add to history
        let history = JSON.parse(localStorage.getItem(EXAM_HISTORY_KEY)) || [];
        history.push(examRecord);
        localStorage.setItem(EXAM_HISTORY_KEY, JSON.stringify(history));
        
        return examID;
    } catch (e) {
        console.error('Failed to save exam to history:', e);
        return null;
    }
}

/**
 * Update an existing exam in history with new answers
 * @param {string} examID - The exam ID to update
 * @param {string} examName - Name/type of the exam (e.g., "SPA-NIHSS", "SPA-SQ")
 * @returns {string} The examID of the updated exam
 */
function updateExamInHistory(examID, examName) {
    try {
        const answers = getAnswersFromStorage();
        
        // Calculate total score
        const totalPoints = sumNumericPoints(Object.values(answers).map(answer => answer.points));
        
        // Get history and find the exam to update
        let history = JSON.parse(localStorage.getItem(EXAM_HISTORY_KEY)) || [];
        const examIndex = history.findIndex(e => e.examID === examID);
        
        if (examIndex === -1) {
            console.error('Exam not found in history:', examID);
            return null;
        }
        
        // Update the exam record
        history[examIndex] = {
            examID: examID,
            examName: examName,
            completedAt: new Date().toISOString(),
            totalScore: totalPoints,
            answers: answers
        };
        
        localStorage.setItem(EXAM_HISTORY_KEY, JSON.stringify(history));
        
        return examID;
    } catch (e) {
        console.error('Failed to update exam in history:', e);
        return null;
    }
}

/**
 * Get all completed exams from history
 * @returns {Array} Array of exam records
 */
function getExamHistory() {
    try {
        return JSON.parse(localStorage.getItem(EXAM_HISTORY_KEY)) || [];
    } catch (e) {
        console.error('Failed to retrieve exam history:', e);
        return [];
    }
}

/**
 * Get a specific exam from history by examID
 * @param {string} examID - The exam ID to retrieve
 * @returns {Object|null} Exam record or null if not found
 */
function getExamByID(examID) {
    try {
        const history = getExamHistory();
        return history.find(exam => exam.examID === examID) || null;
    } catch (e) {
        console.error('Failed to retrieve exam by ID:', e);
        return null;
    }
}

/**
 * Get answer for a specific question
 * @param {string} questionId - The question ID
 * @returns {Object|null} Answer object {points, text, timestamp} or null if not found
 */
function getAnswerForQuestion(questionId) {
    const answers = getAnswersFromStorage();
    return answers[questionId] || null;
}

/**
 * Clear all saved answers from localStorage
 */
function clearAnswersFromStorage() {
    try {
        localStorage.removeItem(EXAM_ANSWERS_KEY);
    } catch (e) {
        console.error('Failed to clear answers from localStorage:', e);
    }
}

/**
 * Complete exam: Save to history, then clear current answers and navigate
 * @param {string} examName - Name/type of the exam (e.g., "SPA-NIHSS", "SPA-SQ")
 * @param {string} redirectUrl - URL to redirect to after completing exam (default: score-results page)
 */
function completeExam(examName, redirectUrl = '../../score-results.html') {
    try {
        // Set current exam name for answer tracking
        currentExamName = examName;
        
        // Check if we're editing an existing exam
        const editingExamID = sessionStorage.getItem('editingExamID');
        let examID;
        
        if (editingExamID) {
            // Update existing exam
            examID = updateExamInHistory(editingExamID, examName);
            // Don't remove editingExamID from sessionStorage yet - it will be removed when we return to score-results
        } else {
            // Save current exam answers to history with new examID
            examID = saveExamToHistory(examName);
        }
        
        if (!examID) {
            console.error('Failed to save exam to history');
            return;
        }
        
        // Clear current answers from localStorage to refresh exam pages
        clearAnswersFromStorage();
        
        // Reset quiz scores in memory
        Object.keys(quizScores).forEach(key => delete quizScores[key]);
        totalScore = 0;
        
        // Navigate to results page
        window.location.href = redirectUrl;
    } catch (e) {
        console.error('Failed to complete exam:', e);
    }
}
// Navigation Function - No longer needed with scrollable layout
// Users can now scroll naturally through the content instead of using buttons

function adjustCarouselHeight() {
    // no-op in single-page layout
    return;
}

function optionsListener() {
    buttons.forEach(button => {
        button.addEventListener('click', (e) => {
            const clicked = e.currentTarget;
            const parentTile = clicked.closest('.slide');

            // Use per-slide storage (quizScores) keyed by data-question-id so
            // each slide's points are retained and the total can be updated
            const questionId = parentTile && parentTile.dataset ? parentTile.dataset.questionId : null;
            const pointsValue = clicked.getAttribute('data-points');
            const newPoints = normalizePoints(pointsValue);
            const newNumericPoints = numericPoints(newPoints);
            const answerText = clicked.textContent.trim();

            // Clear other option UI for this slide
            const options = parentTile.querySelectorAll('.option-btn');
            options.forEach(btn => {
                btn.classList.remove('selected');
                btn.disabled = false;
            });

            // Handle UN (Untestable) explanation inputs visibility
            const unInputs = parentTile.querySelectorAll('.un-explanation-input');
            const unDoneButtons = parentTile.querySelectorAll('.un-done-btn');
            const isUNSelected = clicked.getAttribute('data-points') === 'UN';
            let unReasonText = null;
            unInputs.forEach(input => {
                const unQuestion = input.getAttribute('data-un-question');
                const doneBtn = parentTile.querySelector(`.un-done-btn[data-un-question="${unQuestion}"]`);
                
                if (isUNSelected && unQuestion === clicked.getAttribute('data-un-question')) {
                    input.style.display = 'block';
                    if (doneBtn) doneBtn.style.display = 'block';
                    
                    // Restore UN text from localStorage if it exists
                    const answers = getAnswersFromStorage();
                    if (answers[questionId] && answers[questionId]['un-reason-text']) {
                        input.value = answers[questionId]['un-reason-text'];
                    }
                    
                    // Only add listeners if they haven't been added yet (check for data attribute)
                    if (!doneBtn || !doneBtn.dataset.listenerAdded) {
                        // Add change listener to textarea
                        input.addEventListener('input', (e) => {
                            unReasonText = e.target.value;
                        });
                        
                        // Add click listener to Done/Edit button
                        if (doneBtn) {
                            doneBtn.dataset.listenerAdded = 'true';
                            doneBtn.addEventListener('click', (e) => {
                                e.preventDefault();
                                
                                // Toggle between Done and Edit states
                                const isCurrentlyEditing = doneBtn.innerText === 'Done';
                                
                                if (isCurrentlyEditing) {
                                    // User clicked "Done" - save and lock textarea
                                    unReasonText = input.value;
                                    if (questionId) {
                                        let answers = JSON.parse(localStorage.getItem(EXAM_ANSWERS_KEY)) || {};
                                        if (answers[questionId]) {
                                            answers[questionId]['un-reason-text'] = unReasonText;
                                            localStorage.setItem(EXAM_ANSWERS_KEY, JSON.stringify(answers));
                                            // Refresh results display to show the newly saved UN reason text
                                            updateResultsBreakdownAlways();
                                        }
                                    }
                                    // Lock textarea and change button
                                    input.readOnly = true;
                                    doneBtn.innerText = 'Edit';
                                } else {
                                    // User clicked "Edit" - unlock textarea
                                    input.readOnly = false;
                                    input.focus();
                                    doneBtn.innerText = 'Done';
                                }
                            });
                        }
                    }
                } else {
                    input.style.display = 'none';
                    if (doneBtn) doneBtn.style.display = 'none';
                    input.value = ''; // Clear the input when hidden
                    input.readOnly = false; // Reset to editable when hidden
                    if (doneBtn) doneBtn.innerText = 'Done'; // Reset button text
                }
            });

            // Store/update the score for this question
            const prevPoints = questionId ? numericPoints(quizScores[questionId]) : 0;
            if (questionId) quizScores[questionId] = newPoints;

            // Save answer to localStorage with both points and text
            if (questionId) {
                saveAnswerToStorage(questionId, newPoints, answerText);
            }

            // Recalculate totalScore as delta (keeps existing external uses intact)
            totalScore = totalScore - prevPoints + newNumericPoints;

            // Update clicked button UI
            clicked.classList.add('selected');
            clicked.disabled = true;

            // Mark the question as answered and update displays
            if (parentTile) parentTile.classList.add('answered');
            updateScoreDisplays();
            updateNavButtons();
            // Update missing entries display if on SPA-SQ page
            updateMissingEntriesDisplay();
        });
    });
}

function updateScoreDisplays() {
    if (!totalScoreDisplay) return;
    totalScoreDisplay.forEach(el => {
        if (el) el.innerText = totalScore;
    });
    // Always update the results breakdown
    updateResultsBreakdownAlways();
}

function renderResultsBreakdown(resultsSlide) {
    if (!resultsSlide) return;

    // Find or create the breakdown container placed under the total score paragraph
    let breakdown = resultsSlide.querySelector('.results-breakdown');
    if (!breakdown) {
        breakdown = document.createElement('div');
        breakdown.className = 'results-breakdown';
        // Put it after the paragraph that contains the total-score
        const scorePara = resultsSlide.querySelector('p');
        if (scorePara && scorePara.parentNode) {
            scorePara.parentNode.insertBefore(breakdown, scorePara.nextSibling);
        } else {
            resultsSlide.appendChild(breakdown);
        }
    }

    // Build lines in order of slides (excluding the results slide)
    const lines = [];
    slides.forEach(slide => {
        const qid = slide.dataset ? slide.dataset.questionId : null;
        if (!qid || qid === 'results') return;
        // Skip slides that have no option buttons (content-only slides)
        const optionBtns = slide.querySelectorAll('.option-btn');
        if (!optionBtns || optionBtns.length === 0) return;
        const titleEl = slide.querySelector('h2');
        const title = titleEl ? titleEl.innerText.trim() : `Question ${qid}`;
        const pts = quizScores[qid] !== undefined ? quizScores[qid] : 0;
        const scoreLabel = pts === 'UN' ? 'UN (untestable)' : `${pts} points`;
        lines.push(`<div><strong>${escapeHTML(title)}</strong>: ${escapeHTML(scoreLabel)}</div>`);
    });

    breakdown.innerHTML = lines.join('\n');
}

/**
 * Always render results breakdown to the score-board for persistent visibility
 */
function updateResultsBreakdownAlways() {
    // Find the score-board element
    const scoreBoard = document.querySelector('.score-board');
    if (!scoreBoard) return;

    // Find or create the breakdown container right after the score board
    let breakdown = scoreBoard.querySelector('.results-breakdown');
    if (!breakdown) {
        breakdown = document.createElement('div');
        breakdown.className = 'results-breakdown';
        scoreBoard.appendChild(breakdown);
    }

    // Get current answers to access UN reason text
    const answers = getAnswersFromStorage();

    // Build lines in order of slides (excluding the results slide)
    const lines = [];
    slides.forEach(slide => {
        const qid = slide.dataset ? slide.dataset.questionId : null;
        if (!qid || qid === 'results') return;
        // Skip slides that have no option buttons (content-only slides)
        const optionBtns = slide.querySelectorAll('.option-btn');
        if (!optionBtns || optionBtns.length === 0) return;
        const titleEl = slide.querySelector('h2');
        const title = titleEl ? titleEl.innerText.trim() : `Question ${qid}`;
        const pts = quizScores[qid] !== undefined ? quizScores[qid] : 0;
        const scoreLabel = pts === 'UN' ? 'UN (untestable)' : `${pts} points`;
        let line = `<div><strong>${escapeHTML(title)}</strong>: ${escapeHTML(scoreLabel)}</div>`;
        
        // Add UN reason text if it exists
        if (answers[qid] && answers[qid]['un-reason-text']) {
            line += `<div style="margin-left: 1rem; font-size: 0.9em; color: #555; margin-top: 0.25rem;"><em>Reason: ${escapeHTML(answers[qid]['un-reason-text'])}</em></div>`;
        }
        
        lines.push(line);
    });

    breakdown.innerHTML = lines.join('\n');
}

/**
 * Define all required exam questions that must be answered before finalizing the exam
 * These include all questions with option buttons from NIHSS and Post-NIHSS exams
 */
const REQUIRED_EXAM_QUESTIONS = [
    // SPA-NIHSS.html questions
    { id: '1a', title: '1a. Level of consciousness', exam: 'SPA-NIHSS' },
    { id: '1b', title: '1b. Level of consciousness questions', exam: 'SPA-NIHSS' },
    { id: '1c', title: '1c. Level of consciousness questions', exam: 'SPA-NIHSS' },
    { id: '2', title: '2. Best gaze', exam: 'SPA-NIHSS' },
    { id: '3', title: '3. Visual', exam: 'SPA-NIHSS' },
    { id: '4', title: '4. Facial palsy', exam: 'SPA-NIHSS' },
    { id: '5a', title: '5a. Motor: left arm', exam: 'SPA-NIHSS' },
    { id: '5b', title: '5b. Motor: right arm', exam: 'SPA-NIHSS' },
    { id: '6a', title: '6a. Motor: left leg', exam: 'SPA-NIHSS' },
    { id: '6b', title: '6b. Motor: right leg', exam: 'SPA-NIHSS' },
    { id: '7', title: '7. Limb ataxia', exam: 'SPA-NIHSS' },
    { id: '8', title: '8. Sensory', exam: 'SPA-NIHSS' },
    { id: '9', title: '9. Best language', exam: 'SPA-NIHSS' },
    { id: '10', title: '10. Dysarthria', exam: 'SPA-NIHSS' },
    { id: '11', title: '11. Extinction and Inattention', exam: 'SPA-NIHSS' },
];

/**
 * Check if all required NIHSS questions have been answered
 * Only checks SPA-NIHSS questions for button enable/disable logic
 * @returns {Object} { allAnswered: boolean, missingQuestions: Array<{id, title, exam}> }
 */
function checkAllQuestionsAnswered() {
    const answers = getAnswersFromStorage();
    const missingQuestions = [];
    
    // Only check SPA-NIHSS questions for the "Finalize Exam Details" button
    const nihssQuestions = REQUIRED_EXAM_QUESTIONS.filter(q => q.exam === 'SPA-NIHSS');
    
    nihssQuestions.forEach(question => {
        if (!answers[question.id]) {
            missingQuestions.push(question);
        }
    });
    
    return {
        allAnswered: missingQuestions.length === 0,
        missingQuestions: missingQuestions,
        allMissingQuestions: getAllMissingQuestions() // All missing questions for display
    };
}

/**
 * Get all missing questions (both NIHSS and Post-NIHSS) for display in missing entries
 * @returns {Array<{id, title, exam}>}
 */
function getAllMissingQuestions() {
    const answers = getAnswersFromStorage();
    const missingQuestions = [];
    
    REQUIRED_EXAM_QUESTIONS.forEach(question => {
        if (!answers[question.id]) {
            missingQuestions.push(question);
        }
    });
    
    return missingQuestions;
}

/**
 * Match sidebar links to required questions and reflect their saved-answer status.
 */
function updateSidebarCompletionStatuses() {
    const sidebarLinks = document.querySelectorAll('.sidebar a[href*="#"]');
    if (!sidebarLinks.length) return;

    const answers = getAnswersFromStorage();
    sidebarLinks.forEach(link => {
        link.classList.remove('sidebar-link-missing', 'sidebar-link-complete');
        if (link.classList.contains('sidebar-link-neutral')) return;

        const targetId = decodeURIComponent(link.hash.slice(1));
        const target = document.getElementById(targetId);
        const slide = target && target.closest('.slide');
        const questionId = slide && slide.dataset.questionId;
        const requiredQuestion = REQUIRED_EXAM_QUESTIONS.find(question =>
            question.id === questionId && question.exam === currentExamName
        );

        if (!requiredQuestion) return;

        const isAnswered = Boolean(answers[requiredQuestion.id]);
        link.classList.add(isAnswered ? 'sidebar-link-complete' : 'sidebar-link-missing');
        link.setAttribute('aria-label', `${link.textContent.trim()} — ${isAnswered ? 'completed' : 'incomplete'}`);
    });
}

/**
 * Update the missing entries display and button state
 */
function updateMissingEntriesDisplay() {
    updateSidebarCompletionStatuses();

    const { allAnswered, allMissingQuestions } = checkAllQuestionsAnswered();
    const finalizeBtn = document.querySelector('.complete-exam-btn');
    const missingEntriesDiv = document.querySelector('.missing-entries-container');
    const noticeMessage = document.querySelector('.button-notice-message');
    
    if (!finalizeBtn && !missingEntriesDiv && !noticeMessage) return;
    
    // Update button state - only disabled if NIHSS questions are missing
    if (finalizeBtn) {
        finalizeBtn.disabled = !allAnswered;
        finalizeBtn.style.opacity = allAnswered ? '1' : '0.5';
        finalizeBtn.style.cursor = allAnswered ? 'pointer' : 'not-allowed';
    }
    
    // Update notice message visibility - only show if NIHSS questions are missing
    if (noticeMessage) {
        noticeMessage.style.display = allAnswered ? 'none' : 'block';
    }
    
    // Update missing entries display - show ALL missing questions (both NIHSS and Post-NIHSS)
    if (missingEntriesDiv) {
        if (allMissingQuestions.length === 0) {
            missingEntriesDiv.style.display = 'none';
        } else {
            missingEntriesDiv.style.display = 'block';
            
            // Build the missing entries list with links for all missing questions
            let html = '<h3>Missing Entries</h3><ul>';
            allMissingQuestions.forEach(question => {
                const pageFile = question.exam === 'SPA-NIHSS' ? 'SPA-NIHSS.html' : 'SPA-Post-NIHSS.html';
                const questionId = question.id;
                html += `<li><a href="${pageFile}#${questionId}" class="missing-entry-link" data-question-id="${questionId}" data-exam="${question.exam}">${question.title}</a></li>`;
            });
            html += '</ul>';
            missingEntriesDiv.innerHTML = html;
            
            // Add click handlers to links
            missingEntriesDiv.querySelectorAll('.missing-entry-link').forEach(link => {
                link.addEventListener('click', (e) => {
                    e.preventDefault();
                    const questionId = link.getAttribute('data-question-id');
                    const exam = link.getAttribute('data-exam');
                    const pageFile = exam === 'SPA-NIHSS' ? 'SPA-NIHSS.html' : 'SPA-Post-NIHSS.html';
                    
                    // Store the current question ID so the target page can scroll to it
                    sessionStorage.setItem('scrollToQuestionId', questionId);
                    
                    // Navigate to the page
                    window.location.href = pageFile;
                });
            });
        }
    }
}

function updateNavButtons() {
    updateScoreDisplays();
}

/**
 * Restore previously selected answers from localStorage
 * This is useful when users navigate back to an exam page
 */
function restorePreviousAnswers() {
    const answers = getAnswersFromStorage();
    
    slides.forEach(slide => {
        const questionId = slide.dataset ? slide.dataset.questionId : null;
        if (!questionId || !answers[questionId]) return;
        
        const answer = answers[questionId];
        const optionBtns = slide.querySelectorAll('.option-btn');
        
        // Find and select the button that matches the saved answer
        optionBtns.forEach(btn => {
            const btnPoints = parseInt(btn.getAttribute('data-points'), 10) || 0;
            const btnText = btn.textContent.trim();
            const btnDataPoints = btn.getAttribute('data-points');
            const btnUnQuestion = btn.getAttribute('data-un-question');
            
            // Check if this is a UN button and the answer is also UN
            const isUNButton = btnDataPoints === 'UN';
            const answerIsUN = answer.text && answer.text.startsWith('UN');
            
            // Match based on both points and text to handle duplicate point values
            // For UN buttons, match if both are UN and have the same un-question attribute
            let matches = false;
            if (isUNButton && answerIsUN && btnUnQuestion === questionId) {
                matches = true;
            } else if (!isUNButton && btnPoints === answer.points && btnText === answer.text) {
                matches = true;
            }
            
            if (matches) {
                btn.classList.add('selected');
                btn.disabled = true;
                slide.classList.add('answered');
                
                // Update quizScores for this question
                quizScores[questionId] = answer.points;
                
                // For UN answers, show the textarea and done button
                if (isUNButton && answer['un-reason-text']) {
                    const unReasonInput = slide.querySelector('.un-explanation-input[data-un-question="' + questionId + '"]');
                    const unDoneBtn = slide.querySelector('.un-done-btn[data-un-question="' + questionId + '"]');
                    
                    if (unReasonInput) {
                        // Restore the text
                        unReasonInput.value = answer['un-reason-text'];
                        // Show the textarea and button
                        unReasonInput.style.display = 'block';
                        if (unDoneBtn) {
                            unDoneBtn.style.display = 'block';
                            unDoneBtn.innerText = 'Edit';
                        }
                        // Set to readOnly state since it's been saved
                        unReasonInput.readOnly = true;
                    } else {
                        console.warn('UN textarea not found for question:', questionId);
                    }
                }
            } else {
                btn.classList.remove('selected');
                btn.disabled = false;
            }
        });
    });
    
    // Recalculate total score from restored answers
    totalScore = Object.values(quizScores).reduce((sum, points) => sum + numericPoints(points), 0);
}

// Sort question IDs by numeric prefix first, then any trailing alpha suffix.
function parseQuestionSortKey(questionId) {
    const raw = String(questionId || '').trim();
    const match = raw.match(/(\d+)([A-Za-z]*)/);

    if (!match) {
        return {
            number: Number.MAX_SAFE_INTEGER,
            suffix: raw,
            original: raw
        };
    }

    return {
        number: Number(match[1]),
        suffix: match[2] || '',
        original: raw
    };
}

function compareQuestionIds(a, b) {
    const aKey = parseQuestionSortKey(a);
    const bKey = parseQuestionSortKey(b);

    if (aKey.number !== bKey.number) {
        return aKey.number - bKey.number;
    }

    if (aKey.suffix === bKey.suffix) {
        return aKey.original.localeCompare(bKey.original, undefined, { numeric: true, sensitivity: 'base' });
    }

    if (aKey.suffix === '') return -1;
    if (bKey.suffix === '') return 1;

    return aKey.suffix.localeCompare(bKey.suffix, undefined, { numeric: true, sensitivity: 'base' });
}

function sortQuestionEntries(entries) {
    return [...entries].sort(([a], [b]) => compareQuestionIds(a, b));
}

function sortAnswerObjectForStorage(answers) {
    if (!answers || typeof answers !== 'object') {
        return {};
    }

    return Object.fromEntries(sortQuestionEntries(Object.entries(answers)));
}

function getOrderedQuestionEntries(answers) {
    if (!answers || typeof answers !== 'object') return [];
    return sortQuestionEntries(Object.entries(answers));
}

// Initialize listeners and UI
// First, detect and set the current exam name from the page URL
currentExamName = detectCurrentExamName();

optionsListener();
// Restore any previously saved answers from localStorage
restorePreviousAnswers();
// Set initial UI
updateNavButtons();
// Initialize results breakdown to always show
updateResultsBreakdownAlways();

// Check if we should scroll to a specific question (from missing entries link)
const scrollToQuestionId = sessionStorage.getItem('scrollToQuestionId');
if (scrollToQuestionId) {
    // Find the slide with the matching question ID and scroll to it
    const targetSlide = [...slides].find(slide => slide.dataset.questionId === scrollToQuestionId);
    if (targetSlide) {
        // Use requestAnimationFrame to ensure DOM is fully rendered before scrolling
        requestAnimationFrame(() => {
            targetSlide.scrollIntoView({ behavior: 'smooth', block: 'center' });
        });
    }
    // Clear the session storage so we don't keep scrolling on page refresh
    sessionStorage.removeItem('scrollToQuestionId');
}

// Add a hook to update missing entries display when user returns to SPA-SQ page
window.addEventListener('beforeunload', function() {
    // Store state before leaving the page
    if (currentExamName === 'SPA-SQ') {
        // The display will be refreshed when the page loads
    }
});

// Also update when the page is about to become visible (from browser back button)
if (document.hidden !== undefined) {
    document.addEventListener('visibilitychange', function() {
        if (!document.hidden && currentExamName === 'SPA-SQ') {
            // Page is becoming visible - refresh the display
            updateMissingEntriesDisplay();
        }
    });
}

// Expose completeExam for window scope
window.completeExam = completeExam;
window.checkAllQuestionsAnswered = checkAllQuestionsAnswered;
window.updateMissingEntriesDisplay = updateMissingEntriesDisplay;