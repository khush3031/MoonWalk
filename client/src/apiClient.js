import { API_BASE_URL, ENDPOINTS } from "./api";

export const commonApi = async ({ action, payload = {} }) => {
    try {
        const method = action?.method || '', route = action?.route || ''
        if (!route && !method) throw new Error(`Endpoint key "${action}" does not exist.`);
        const url = new URL(API_BASE_URL + route);
        let body
        if(method == "GET" || method == 'get') {
            console.log("GET request - appending query params")
            Object.keys(payload).forEach(key => {
                if (payload[key]) url.searchParams.append(key, payload[key]);
            });
        }
        else body = JSON.stringify(payload)
        const option = {
            method,
            ...(body ? { body } : {}),
            headers: { 'Content-Type': 'application/json' }
        }
        const response = await fetch(url.toString(), option);        
        if (!response.ok) throw new Error(`Galactic link error: ${response}`);
        return await response.json();
    } catch (error) {
        console.error("Error - commonApi ", error)
    }
}