export const parsePricePerPerson = (value: unknown): number | null => {
    if ((typeof value !== "string" && typeof value !== "number") || String(value).trim() === "") {
        return null;
    }

    const price = Number(value);
    return Number.isFinite(price) && price >= 0 ? price : null;
};
