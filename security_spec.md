# Security Specification — А.В.И. Portal

## 1. Data Invariants
1. **Identity & Privilege Isolation**: No user may assign themselves `role: 'council_o7'` or `status: 'approved'` during registration or profile updates (except the verified bootstrapped administrator `hggfxxh966@gmail.com`).
2. **PII Separation**: Email addresses are stored exclusively in `usersPrivate/{userId}` and readable only by the owner or approved Council O7 administrators. `usersPublic/{userId}` contains zero PII.
3. **Approval Gate**: Pending or rejected accounts (`status != 'approved'`) cannot read or write Empires, Forum Topics, Forum Replies, or Forum Likes.
4. **Council O7 Governance**: Only verified `council_o7` members may create, edit, or delete Empires, approve/reject user applications, pin forum topics, or post in the `announcements` section.
5. **Relational & Atomic Integrity**: Replies require an existing parent `forumTopics/{topicId}` document. Likes (`forumLikes`) and counter updates (`likesCount`) must execute atomically in the same batch (`existsAfter` / `!existsAfter`).
6. **Temporal Integrity & Immutability**: `createdAt`, `joinedAt`, `updatedAt` must equal `request.time`; `uid`, `authorId`, `createdBy`, `joinedAt`, and `createdAt` are immutable after creation.

## 2. "Dirty Dozen" Attack Payloads (Expected: `PERMISSION_DENIED`)
1. `usersPublic/{uid}` create with `role: 'council_o7'` or `status: 'approved'` by a non-admin user.
2. `usersPublic/{uid}` create with an extra shadow field `isVerified: true`.
3. `usersPublic/{uid}` update by owner attempting to change `status` from `'pending'` to `'approved'`.
4. `usersPublic/{otherUid}` update by non-admin user attempting to alter another player's `nickname`.
5. `usersPrivate/{otherUid}` read (`get` or `list`) by a standard `approved` member to harvest user emails.
6. `empires/{empireId}` create or update by an `approved` non-council member.
7. `empires/{empireId}` create with `membersList` exceeding 100 items or an oversized 1KB `id`.
8. `forumTopics/{topicId}` create in `section: 'announcements'` by a standard `approved` member.
9. `forumTopics/{topicId}` update by author attempting to set `isPinned: true` or forge `likesCount: 9999`.
10. `forumTopics/{topicId}` create with forged `authorId` belonging to another user or backdated `createdAt`.
11. `forumTopics/{missingId}/replies/{replyId}` create under a non-existent parent topic.
12. `forumLikes/{fakeId}` create where document ID does not match `{targetType}_{targetId}_{auth.uid}`.
