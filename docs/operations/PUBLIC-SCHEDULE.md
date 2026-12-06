# Updating the public schedule

Sunday worship, the address and School of Ministry wording come from apps/website/data/visit.json. The build uses those values on Home, Contact and Events. Directions search for the published address.

## Move or cancel one all-night service

A repository administrator can publish exceptions through GitHub. Open Settings → Secrets and variables → Actions → Variables. Create or edit the repository variable ALL_NIGHT_CHANGES. Keep a separate line for each affected month, using the original service month on the left. For example:

    2027-01 = 2027-01-22
    2027-02 = cancelled

Keep other applicable lines when editing. Remove a line to restore the usual last Friday. Open Actions → Publish public website → Run workflow and choose main. A successful deployment applies the same schedule to Home and Events. A failed validation leaves the preceding deployment live. Check the next service and the Schedule changes disclosure on both pages. The visitor's browser advances the date using Accra calendar days. Without JavaScript visitors can read the recurrence and published exceptions.
