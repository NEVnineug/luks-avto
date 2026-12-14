/*
 * Налаштування сайту «Люкс Авто».
 *
 * formEndpoint — адреса, куди надсилаються заявки з усіх форм (POST, multipart/form-data).
 *   Підходить будь-який сервіс прийому форм: Formspree, Getform, Basin, FormSubmit,
 *   власний скрипт на сервері чи Google Apps Script → Telegram-бот.
 *   Приклади:
 *     'https://formspree.io/f/xxxxxxx'
 *     'https://formsubmit.co/ajax/luks.avtoshkola@gmail.com'
 *
 *   Поки адресу не вказано, форма не губить заявку: вона формує готовий текст,
 *   копіює його й пропонує надіслати в Telegram, Viber чи на email в один дотик.
 *
 * extraFields — службові поля, які додаються до кожної заявки
 *   (наприклад, тема листа для FormSubmit: { _subject: 'Нова заявка з сайту' }).
 */
window.LUKS_CONFIG = {
  formEndpoint: '',
  extraFields: {
    _subject: 'Нова заявка з сайту luks-avto.com.ua'
  },
  email: 'luks.avtoshkola@gmail.com'
};
