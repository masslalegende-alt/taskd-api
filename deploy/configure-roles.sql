SELECT format(
  'ALTER ROLE identity_service LOGIN PASSWORD %L',
  :'identity_password'
) \gexec

SELECT format(
  'ALTER ROLE offer_service LOGIN PASSWORD %L',
  :'offer_password'
) \gexec
