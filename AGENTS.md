# Project architecture rules

- Store the approved exam configuration as one shared record and route admin and approval writes through the common persistence helper; this prevents divergent configurations across prep managers.
- Calculate syllabus completion from exam-config-linked tasks plus saved manual progress; this keeps completion percentages aligned with the student's assigned syllabus.
- Retain direct chat messages permanently, without delete access or delete UI; this keeps each contact's conversation history available.
- Centralize visual roles in semantic theme tokens and shared UI variants so every portal stays consistent without page-specific color drift.