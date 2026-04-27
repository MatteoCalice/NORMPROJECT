document.addEventListener('DOMContentLoaded', () => {

    // --- 1. SELETTORI GLOBALI ---
    const cartOverlay = document.getElementById('cart-overlay');
    const openCartBtn = document.getElementById('open-cart-btn');
    const closeCartBtn = document.getElementById('close-cart-btn');
    const cartItemsContainer = document.getElementById('cart-items-container');
    const cartTotalElement = document.getElementById('cart-total');
    const cartCountElement = document.getElementById('cart-count'); 
    const checkoutBtn = document.getElementById('checkout-btn');     

    // --- FUNZIONE PER L'ANIMAZIONE ---
    const toggleGlitch = (element) => {
        if (!element) return;
        element.classList.add('glitch-active');
        setTimeout(() => {
            element.classList.remove('glitch-active');
        }, 500); 
    };
    // ----------------------------------------------------

    // --- 2. GESTIONE CARRELLO, INVENTARIO E TOTALE ---
    
    let cart = JSON.parse(localStorage.getItem('normCart')) || [];
    let inventory = JSON.parse(localStorage.getItem('normInventory')) || {}; 

    const saveCart = () => {
        localStorage.setItem('normCart', JSON.stringify(cart));
    };
    
    const getVariantStock = (productId, size, color) => {
        return 999; 
    };
    
    const calculateTotals = () => {
        let subtotal = cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);
        const shippingCost = (subtotal > 0 && subtotal < 150) ? 7.00 : 0.00; 
        const total = subtotal + shippingCost;
        return { subtotal, shippingCost, total };
    };

    const renderCart = () => {
        if (!cartItemsContainer || !cartTotalElement || !cartCountElement) return;

        cartItemsContainer.innerHTML = '';
        const { total } = calculateTotals();

        if (cart.length === 0) {
            cartItemsContainer.innerHTML = '<p class="empty-cart-message">Il carrello è vuoto.</p>';
            if(checkoutBtn) checkoutBtn.disabled = true;
        } else {
            if(checkoutBtn) checkoutBtn.disabled = false;
            
            cart.forEach((item, index) => {
                const itemTotal = item.price * item.quantity;
                const sizeInfo = item.size ? ` / ${item.size}` : '';
                const colorInfo = item.color ? ` / ${item.color}` : '';
                
                const itemElement = document.createElement('div');
                itemElement.classList.add('cart-item');
                itemElement.innerHTML = `
                    <div class="item-info">
                        <h4>${item.name}</h4>
                        <p>Qtà: ${item.quantity} x € ${item.price.toFixed(2)}${sizeInfo}${colorInfo}</p>
                    </div>
                    <div class="item-details">
                        <span class="item-price">€ ${itemTotal.toFixed(2)}</span>
                        <button class="remove-btn" data-index="${index}">RIMUOVI</button>
                    </div>
                `;
                cartItemsContainer.appendChild(itemElement);
            });
        }

        cartTotalElement.textContent = `€ ${total.toFixed(2)}`;
        cartCountElement.textContent = cart.reduce((sum, item) => sum + item.quantity, 0); 
        saveCart();
    };
    
    window.addItemToCart = (productId, name, price, quantity = 1, size = null, color = null) => {
        const sizeKey = size || 'default';
        const colorKey = color || 'default';
        const variantId = `${productId}-${sizeKey}-${colorKey}`;
        
        const availableStock = getVariantStock(productId, size, color);

        if (availableStock === 0) {
            alert("Questa variante è esaurita e non può essere aggiunta al carrello.");
            return;
        }
        
        const quantityInCart = cart.find(item => item.variantId === variantId)?.quantity || 0;
        
        if (availableStock !== 999 && (quantityInCart + quantity > availableStock)) { 
            alert(`Siamo spiacenti, solo ${availableStock} unità sono disponibili per questa variante. Hai già ${quantityInCart} nel carrello.`);
            return;
        }
        
        const existingItem = cart.find(item => item.variantId === variantId);

        if (existingItem) {
            existingItem.quantity += quantity;
        } else {
            cart.push({ variantId, id: productId, name, price: parseFloat(price), quantity: quantity, size, color });
        }
        
        renderCart();
        
        if (cartCountElement) {
             toggleGlitch(cartCountElement); 
        }
        
        if (cartOverlay) {
            cartOverlay.classList.add('is-open'); 
            cartOverlay.style.display = 'flex';
        }
    };

    const removeItemFromCart = (index) => {
        cart.splice(index, 1);
        renderCart();
        if (window.location.pathname.includes('checkout.html') || window.location.pathname.includes('payment.html')) {
            if (typeof renderCheckoutSummary === 'function') {
                renderCheckoutSummary();
            }
        }
    };
    
    // --- LISTENER CARRELLO ---
    if(openCartBtn) {
        openCartBtn.addEventListener('click', (e) => {
            e.preventDefault();
            if(cartOverlay) {
                cartOverlay.classList.add('is-open');
                cartOverlay.style.display = 'flex';
            }
        });
    }

    if(closeCartBtn) {
        closeCartBtn.addEventListener('click', () => {
            if(cartOverlay) {
                cartOverlay.classList.remove('is-open');
                setTimeout(() => { cartOverlay.style.display = 'none'; }, 400); 
            }
        });
    }
    
    if(checkoutBtn) {
        checkoutBtn.addEventListener('click', (e) => {
            e.preventDefault();
            if (cart.length > 0) {
                window.location.href = 'checkout.html';
            }
        });
    }
    
    if (cartItemsContainer) {
        cartItemsContainer.addEventListener('click', (e) => {
            if (e.target.classList.contains('remove-btn')) {
                removeItemFromCart(parseInt(e.target.getAttribute('data-index')));
            }
        });
    }

    renderCart();


    // --- 3. GESTIONE PAGINE DETTAGLIO PRODOTTO & CAMBIO IMMAGINE ---

    const addToCartDetailBtn = document.getElementById('add-to-cart-detail');
    const quantitySelector = document.getElementById('quantity-selector');
    
    const productMainImage = document.getElementById('product-main-image');

    // Funzione per cambiare l'immagine principale
    const updateProductImage = (imageUrl) => {
        if (productMainImage && imageUrl) {
            productMainImage.style.backgroundImage = `url(${imageUrl})`;
            productMainImage.style.backgroundSize = 'cover';
            productMainImage.style.backgroundPosition = 'center';
            productMainImage.style.minHeight = '350px'; 
        }
    };


    if (addToCartDetailBtn) {
        
        const sizeOptions = document.querySelectorAll('.size-option');
        const colorOptions = document.querySelectorAll('.color-option');
        const productId = addToCartDetailBtn.getAttribute('data-id');
        
        let selectedSize = null;
        let selectedColor = null;

        const checkTotalProductStock = () => {
             return true; 
        };

        const updateOptionAvailability = () => {
            sizeOptions.forEach(btn => btn.classList.remove('sold-out'));
            colorOptions.forEach(btn => btn.classList.remove('sold-out'));
        };
        
        const updateSelection = (options, value, type) => {
            
            const isProductTotallySoldOut = !checkTotalProductStock();

            if (isProductTotallySoldOut) {
                addToCartDetailBtn.disabled = true;
                addToCartDetailBtn.textContent = 'PRODOTTO ESAURITO';
                return; 
            }
            
            const wasSelected = value && value.classList.contains('selected');

            if (options) {
                options.forEach(btn => btn.classList.remove('selected'));
            }

            if (value && !value.classList.contains('sold-out') && !wasSelected) {
                value.classList.add('selected');
                if (type === 'size') selectedSize = value.textContent;
                if (type === 'color') selectedColor = value.textContent;
            } else {
                if (type === 'size') selectedSize = null;
                if (type === 'color') selectedColor = null;
            }

            const sizeRequired = sizeOptions.length > 0;
            const colorRequired = colorOptions.length > 0;
            const isReady = (!sizeRequired || selectedSize) && (!colorRequired || selectedColor);
            
            let stock = 999;
            let stockCheckOk = true;

            if (isReady) {
                stock = getVariantStock(productId, selectedSize, selectedColor);
                if (stock === 0) {
                    stockCheckOk = false;
                }
            }


            if (isReady && stockCheckOk) {
                addToCartDetailBtn.disabled = false;
                let buttonText = 'AGGIUNGI AL CARRELLO';
                
                const variants = [];
                if (selectedSize) variants.push(selectedSize);
                if (selectedColor) variants.push(selectedColor);
                
                if (variants.length > 0) {
                    buttonText = `AGGIUNGI AL CARRELLO (${variants.join(' / ')})`;
                }
                
                if (stock !== 999) {
                    buttonText += ` | Rimaste: ${stock}`;
                }
                
                addToCartDetailBtn.textContent = buttonText;
            } else {
                addToCartDetailBtn.disabled = true;
                
                if (!stockCheckOk && isReady) {
                     addToCartDetailBtn.textContent = 'SOLD OUT';
                } else {
                    let warningText = 'SELEZIONA ';
                    if (sizeRequired && !selectedSize) warningText += 'TAGLIA ';
                    if (colorRequired && !selectedColor) warningText += 'COLORE ';
                    addToCartDetailBtn.textContent = warningText.trim();
                }
            }
        };

        sizeOptions.forEach(btn => {
            btn.addEventListener('click', () => updateSelection(sizeOptions, btn, 'size'));
        });
        
        colorOptions.forEach(btn => {
            btn.addEventListener('click', () => {
                updateSelection(colorOptions, btn, 'color'); 
                
                const imageUrl = btn.getAttribute('data-image-url');
                if (imageUrl) {
                    updateProductImage(imageUrl);
                }
            });
        });


        addToCartDetailBtn.addEventListener('click', () => {
            const quantity = quantitySelector ? parseInt(quantitySelector.value) : 1;
            
            const sizeRequired = sizeOptions.length > 0;
            const colorRequired = colorOptions.length > 0;
            const isReady = (!sizeRequired || selectedSize) && (!colorRequired || selectedColor);
            
            const stock = getVariantStock(productId, selectedSize, selectedColor);

            if (isReady && stock > 0) {
                const name = addToCartDetailBtn.getAttribute('data-name');
                const price = addToCartDetailBtn.getAttribute('data-price');
                window.addItemToCart(productId, name, price, quantity, selectedSize, selectedColor);
                updateOptionAvailability(); 
            } else {
                alert("Assicurati di aver selezionato tutte le opzioni richieste e che l'articolo sia disponibile.");
            }
        });
        
        updateOptionAvailability(); 
        updateSelection(null, null, null);
        
        // --- FIX: IMPOSTA L'IMMAGINE PREDEFINITA ALL'AVVIO ---
        if (colorOptions.length > 0 && productMainImage) {
            // Controlla se il primo pulsante colore ha un URL immagine
            const initialImageUrl = colorOptions[0].getAttribute('data-image-url');
            if (initialImageUrl) {
                // Carica l'immagine, seleziona il pulsante (come se fosse cliccato) e aggiorna la UI
                updateProductImage(initialImageUrl);
                colorOptions[0].classList.add('selected'); // Seleziona visualmente il primo
                
                // Imposta i valori selezionati per la UI (come se fosse stato chiamato updateSelection)
                const isSizeRequired = sizeOptions.length > 0;
                const isColorRequired = colorOptions.length > 0;
                
                if(isColorRequired) selectedColor = colorOptions[0].textContent;
                
                // Forza l'aggiornamento del pulsante "AGGIUNGI AL CARRELLO"
                updateSelection(null, null, null);

            }
        }
        // Se non ci sono opzioni colore, e non c'è un'immagine di sfondo statica, il div rimarrà vuoto.
        // In un sito reale, in questo caso avresti un fallback statico.

    }


    // --- 4. GESTIONE CHECKOUT MULTI-PAGINA ---

    const isShippingPage = window.location.pathname.endsWith('checkout.html');
    const isPaymentPage = window.location.pathname.endsWith('payment.html');
    const isThanksPage = window.location.pathname.endsWith('ringraziamento.html');

    if (isShippingPage || isPaymentPage || isThanksPage) {
        
        const summaryItemsContainer = document.getElementById('summary-items'); 
        const subtotalElement = document.getElementById('subtotal');           
        const shippingElement = document.getElementById('checkout-shipping');  
        const totalElement = document.getElementById('total');                 
        
        window.renderCheckoutSummary = (targetCart = cart) => {
            const activeCart = targetCart;
            
            if (activeCart.length === 0 && (isShippingPage || isPaymentPage)) { 
                if (!window.location.pathname.endsWith('index.html')) {
                   alert("Il tuo carrello è vuoto. Reindirizzamento allo Shop.");
                   setTimeout(() => { window.location.href = 'index.html'; }, 100); 
                }
                return { total: 0 };
            }
            
            const calculateActiveTotals = (activeCart) => {
                 let subtotal = activeCart.reduce((sum, item) => sum + (item.price * item.quantity), 0);
                 const shippingCost = (subtotal > 0 && subtotal < 150) ? 7.00 : 0.00; 
                 const total = subtotal + shippingCost;
                 return { subtotal, shippingCost, total };
            };
            
            const { subtotal, shippingCost, total } = calculateActiveTotals(activeCart); 
            
            if(summaryItemsContainer) summaryItemsContainer.innerHTML = ''; 
            
            activeCart.forEach(item => {
                const sizeInfo = item.size ? ` / ${item.size}` : '';
                const colorInfo = item.color ? ` / ${item.color}` : '';
                
                const itemElement = document.createElement('p');
                itemElement.classList.add('checkout-item-summary');
                itemElement.innerHTML = `<span>${item.quantity}x ${item.name}${sizeInfo}${colorInfo}</span> € ${(item.price * item.quantity).toFixed(2)}`;
                
                if(summaryItemsContainer) summaryItemsContainer.appendChild(itemElement); 
            });
            
            if(subtotalElement) subtotalElement.textContent = `€ ${subtotal.toFixed(2)}`;
            if(shippingElement) shippingElement.textContent = shippingCost === 0.00 ? 'GRATIS' : `€ ${shippingCost.toFixed(2)}`;
            if(totalElement) totalElement.textContent = `€ ${total.toFixed(2)}`;
            
            return { total };
        };
        
        const loadShippingData = (page) => {
            const savedData = localStorage.getItem('normShippingData');
            const savedOrder = localStorage.getItem('normLastOrder');

            if (page === 'thanks' && savedOrder) {
                 return JSON.parse(savedOrder);
            }
            
            if (savedData) {
                const data = JSON.parse(savedData);
                
                if (page === 'shipping') {
                    if (document.getElementById('email')) document.getElementById('email').value = data.email || '';
                    if (document.getElementById('name')) document.getElementById('name').value = data.name || '';
                    if (document.getElementById('address')) document.getElementById('address').value = data.address || '';
                    if (document.getElementById('city')) document.getElementById('city').value = data.city || '';
                    if (document.getElementById('zip')) document.getElementById('zip').value = data.zip || '';
                } else if (page === 'payment') {
                    const shippingDisplay = document.getElementById('shipping-display');
                    if (shippingDisplay) {
                        shippingDisplay.innerHTML = `
                            <p><strong>Nome:</strong> ${data.name}</p>
                            <p><strong>Email:</strong> ${data.email}</p>
                            <p><strong>Indirizzo:</strong> ${data.address}, ${data.zip} ${data.city}</p>
                        `;
                    }
                    const { total } = calculateTotals(); 
                    const totalFinalDisplay = document.getElementById('total-final-display');
                    if (totalFinalDisplay) {
                         totalFinalDisplay.textContent = `€ ${total.toFixed(2)}`;
                    }
                }
                return data;
            } else if (page === 'payment' && !isThanksPage) {
                 window.location.href = 'checkout.html';
                 return null;
            }
            return null;
        };


        if (isShippingPage) {
            const shippingForm = document.getElementById('shipping-form');
            const nextStepButton = document.getElementById('next-step-button');

            window.renderCheckoutSummary(); 
            loadShippingData('shipping'); 

            if (nextStepButton) {
                nextStepButton.addEventListener('click', (e) => {
                    e.preventDefault(); 
                    
                    if (shippingForm && shippingForm.checkValidity()) {
                        
                        const shippingData = {
                            email: document.getElementById('email').value,
                            name: document.getElementById('name').value,
                            address: document.getElementById('address').value,
                            city: document.getElementById('city').value,
                            zip: document.getElementById('zip').value
                        };
                        localStorage.setItem('normShippingData', JSON.stringify(shippingData));

                        window.location.href = 'payment.html'; 
                    } else if (shippingForm) {
                        shippingForm.reportValidity(); 
                    }
                });
            }
        }

        if (isPaymentPage) {
            window.renderCheckoutSummary(); 
            const shippingData = loadShippingData('payment'); 
            
            const placeOrderBtn = document.getElementById('place-order-btn');

            if (placeOrderBtn) {
                placeOrderBtn.addEventListener('click', (e) => {
                    e.preventDefault();
                    
                    if (!shippingData || cart.length === 0) {
                        alert("Errore: Dati mancanti o carrello vuoto. Torna alla spedizione.");
                        window.location.href = 'checkout.html';
                        return;
                    }
                    
                    const paymentSuccess = true; 
                    
                    if (paymentSuccess) {
                        
                        localStorage.setItem('normLastOrder', JSON.stringify({
                            items: cart,
                            shipping: shippingData,
                            totals: calculateTotals()
                        }));

                        cart = []; 
                        saveCart(); 
                        localStorage.removeItem('normShippingData'); 
                        
                        window.location.href = 'ringraziamento.html'; 
                        
                    } else {
                        alert("Il pagamento non è andato a buon fine. Riprova.");
                    }

                });
            }
        }
        
        if (isThanksPage) {
            const orderData = loadShippingData('thanks');
            const emailDisplay = document.getElementById('thank-you-email');
            const orderIdDisplay = document.getElementById('order-id-display');
            
            if (orderData) {
                const orderId = 'NØRM-' + Math.floor(Math.random() * 90000 + 10000);
                
                if (emailDisplay) emailDisplay.textContent = orderData.shipping.email;
                if (orderIdDisplay) orderIdDisplay.textContent = orderId;
                
                window.renderCheckoutSummary(orderData.items); 
                
                localStorage.removeItem('normLastOrder');

            } else {
                window.location.href = 'index.html'; 
            }
        }
    }
    
    // --- 5. ATTIVAZIONE ANIMAZIONE MOTTO & COOKIE ---
    
    // Glitch Motto
    const heroMottoElement = document.getElementById('hero-motto-animation');
    if (heroMottoElement) {
        const spans = heroMottoElement.querySelectorAll('.glitch-text');
        setTimeout(() => {
            spans.forEach(span => {
                toggleGlitch(span);
            });
        }, 50); 
    }

    // Cookie Banner
    const cookieBanner = document.getElementById('cookie-banner');
    const acceptCookiesBtn = document.getElementById('accept-cookies');
    
    if (cookieBanner && acceptCookiesBtn) {
        if (!localStorage.getItem('cookiesAccepted')) {
            cookieBanner.classList.remove('cookie-hidden');
        }

        acceptCookiesBtn.addEventListener('click', () => {
            localStorage.setItem('cookiesAccepted', 'true');
            cookieBanner.classList.add('cookie-hidden');
        });
    }

    // --- 6. GESTIONE ANIMAZIONI SCROLL ---
const elementsToAnimate = document.querySelectorAll('.animate-in');

const checkVisibility = () => { const windowHeight = window.innerHeight;

elementsToAnimate.forEach(element => {

const elementTop = element.getBoundingClientRect().top;

if (elementTop <

windowHeight * 0.85) {

element.classList.add('visible');

}

});

};

checkVisibility();

window.addEventListener('scroll', checkVisibility);

});