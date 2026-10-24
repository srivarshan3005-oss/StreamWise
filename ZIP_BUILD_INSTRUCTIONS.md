# Build a clean StreamWise ZIP

This archive should contain source code and documentation only. Do not include dependencies, build output, personal data, API keys, or local secret files.

## Windows PowerShell

From the folder that contains `StreamWise`:

```powershell
Compress-Archive -Path .\StreamWise -DestinationPath .\StreamWise-Complete-Project.zip -Force
```

Before sharing the ZIP, inspect its contents and make sure these files are not present:

- `.env.local`, `.env.production`, or any real `.env` file
- `services/api/.dev.vars` (the example file is safe to share)
- API tokens, passwords, account exports, local watchlist backups
- `node_modules`, `.wrangler`, `.expo`, `dist`, or test coverage output

## Verification

```powershell
Expand-Archive .\StreamWise-Complete-Project.zip -DestinationPath .\zip-check -Force
Get-ChildItem .\zip-check -Recurse
```

For a full functional check, install dependencies and run the commands in the README (`npm run typecheck`, `npm test`, `npm run build`). A valid ZIP archive does not prove that the app builds or works at runtime.

## Free-first reminder

The source code can be developed locally without a paid API. Live provider integrations are optional and subject to provider terms, quotas, attribution, and current pricing. Never add movie files unless the rights and source terms explicitly permit it.
