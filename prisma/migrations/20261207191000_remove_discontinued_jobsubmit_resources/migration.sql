-- These tables are conclusively identified as the discontinued Capt. Bob
-- Cedis JobSubmit application: they exactly match that application's 14
-- historical migrations and form a closed public-schema relationship graph.
-- The Supabase Auth service is separate and is not modified here.
DROP TABLE IF EXISTS
  public."AuditLog",
  public."Business",
  public."BusinessMembership",
  public."CustomerUpload",
  public."Job",
  public."JobAssignment",
  public."JobAttachment",
  public."JobCustomer",
  public."JobMessage",
  public."JobMessageAttachment",
  public."JobNote",
  public."JobPricing",
  public."JobQueueOverride",
  public."JobQuotation",
  public."JobStatusHistory",
  public."Notification",
  public."PickupVerification",
  public."QuotationCounteroffer",
  public."Service",
  public."ServiceImage",
  public."StaffConversation",
  public."StaffConversationParticipant",
  public."StaffMessage",
  public."StaffMessageAttachment",
  public."StarLedger",
  public."User",
  public."WorkerInvitation",
  public."WorkerProfile",
  public."WorkerServiceSkill",
  public."_prisma_migrations"
CASCADE;
