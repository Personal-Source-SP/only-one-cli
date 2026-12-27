# Guide: api-map

Read this guide only when you write or fix a API map.

## Sources

- The list of screens and routes in the frontend.
- API calls in the frontend, and controllers in the backend.
- The design or a running environment for each screen.

## Steps

1. List every screen from the menu or the router. Count them before you write.
2. Trace each area and button to the endpoint that it calls.
3. Compare each endpoint with the backend code to set its status.
4. Put a picture of the screen before its table. Number the areas in both.
5. Fill the screen and data matrix from the backend queries.
6. Recalculate the totals after the last screen.

## Minimum

| Part | Minimum |
| :--- | :--- |
| Screen | One screenshot or redrawn screen, unless the screen does not exist yet |
| Row | Area, method and path, result, tables, and status |
| Missing endpoint | Status `Chưa có` and one row in `Việc còn chờ` |
| Totals | Match the number of rows in the page |

Use `images/` in the document folder for screenshots. Hide real customer data first.

## Done When

- Every screen in the menu has one card.
- Every status comes from code, not from a plan.
- The totals, the cards, and the matrix agree.
