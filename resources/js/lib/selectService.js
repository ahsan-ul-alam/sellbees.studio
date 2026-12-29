export const SELECT_SERVICE_EVENT = 'studio:select-service';

/**
 * Pre-select a service in the inquiry form and scroll to the contact section.
 */
export function selectService(serviceId) {
    if (serviceId) {
        window.dispatchEvent(new CustomEvent(SELECT_SERVICE_EVENT, { detail: serviceId }));
    }

    document.getElementById('contact')?.scrollIntoView({ behavior: 'smooth' });
}
