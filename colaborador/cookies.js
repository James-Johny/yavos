const divCookies = document.getElementById('cookies');
const acceptButton = document.getElementById('accept-cookies');
const cookiesMessage = document.getElementById('cookies-message');

divCookies.style.display = 'none';

acceptButton.addEventListener('click', () => {
    divCookies.style.display = 'none';
    localStorage.setItem('cookiesAccepted', 'true');
});

window.addEventListener('load', () => {
    const cookiesAccepted = localStorage.getItem('cookiesAccepted');
    if (!cookiesAccepted) {
        divCookies.style.display = 'block';
        divCookies.style.position = 'fixed';
        divCookies.style.bottom = '0';
        divCookies.style.left = '0';
        divCookies.style.width = '100%';
        divCookies.style.height = '100%';
        divCookies.style.display = 'flex';
        divCookies.style.justifyContent = 'center';
        divCookies.style.alignItems = 'center';
        divCookies.style.flexFlow = 'row wrap';
        divCookies.style.fontSize = '5rem';
        divCookies.style.color = 'var(--purple3)';
        divCookies.style.backgroundColor = '#f1f1f1';
        divCookies.style.opacity = '0.8';
        divCookies.style.padding = '10px';
        divCookies.style.textAlign = 'center';
        divCookies.style.zIndex = '9999999';
        acceptButton.style.position = 'fixed';
        acceptButton.style.bottom = '30rem';
        cookiesMessage.style.position = 'fixed';
        cookiesMessage.style.bottom = '35rem';
    }
});