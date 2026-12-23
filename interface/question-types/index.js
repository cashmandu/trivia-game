// Ways to ask a question. To add typed answers or numbers later, write another
// file with the same functions as multiple-choice.js and list it here.

import multipleChoice from './multiple-choice.js';

export const questionTypes = { 'multiple-choice': multipleChoice };

export const typeOf = (question) => question.type ?? 'multiple-choice';
