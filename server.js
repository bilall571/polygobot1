require("dotenv").config();
const { Telegraf, Markup } = require("telegraf");
const fs = require("fs");

const bot = new Telegraf(process.env.BOT_TOKEN);
const ADMIN_ID = String(process.env.ADMIN_ID);

const DB_FILE = "./database.json";
const USERS_FILE = "./users.json";

const adminState = {};

// Fayllar yaratish
if (!fs.existsSync(DB_FILE)) {
    fs.writeFileSync(DB_FILE, JSON.stringify({ books: {} }, null, 2));
}

if (!fs.existsSync(USERS_FILE)) {
    fs.writeFileSync(USERS_FILE, JSON.stringify({}, null, 2))
}

const loadDB = () => JSON.parse(fs.readFileSync(DB_FILE));
const saveDB = (db) => fs.writeFileSync(DB_FILE, JSON.stringify(db, null, 2));

const loadUsers = () => JSON.parse(fs.readFileSync(USERS_FILE));
const saveUsers = (u) => fs.writeFileSync(USERS_FILE, JSON.stringify(u, null, 2));

function saveUser(ctx) {
    const users = loadUsers();

    users[ctx.from.id] = {
        id: ctx.from.id,
        name: ctx.from.first_name || "",
        username: ctx.from.username || ""
    };

    saveUsers(users);
}

// START
bot.start(async (ctx) => {

    saveUser(ctx);

    const name = ctx.from.first_name || "Do'st";

    const buttons = [
    ["📚 Kitoblar"],
    ["🌐 Havolalar", "💰 Donat"],
    ["ℹ️ Yordam"]
];Markup.keyboard(buttons).resize()

if (String(ctx.from.id) === ADMIN_ID) {
    buttons.push(["👑 Admin"]);
}

    await ctx.reply(
`👋 Salom ${name}!

Kerakli bo'limni tanlang 👇`,
        Markup.keyboard(buttons).resize()
    );
});


bot.action("main_menu", async (ctx) => {

    await ctx.answerCbQuery();

    const buttons = [
        ["📚 Kitoblar"],
        ["🌐 Havolalar", "💰 Donat"],
        ["ℹ️ Yordam"]
    ];

    if (String(ctx.from.id) === ADMIN_ID) {
        buttons.push(["👑 Admin"]);
    }

    return ctx.reply(
        "🏠 Asosiy menyu",
        Markup.keyboard(buttons).resize()
    );
});


bot.hears("🔍 Qidirish", async (ctx) => {

    adminState[ctx.from.id] = {
        step: "search_book"
    };

    await ctx.reply(
        "🔍 Kitob nomini yozing:"
    );

});

// HAVOLALAR
bot.hears("🌐 Havolalar", async (ctx) => {
    await ctx.reply("🌐 Havolalar hali qo'shilmagan.");
});

bot.hears("🌐 Havolalar", async (ctx) => {

    await ctx.reply(
        "🌐 Rasmiy havolalar",
        Markup.inlineKeyboard([
            [
                Markup.button.url(
                    "🎮 Steam",
                    "STEAM_LINK"
                )
            ],
            [
                Markup.button.url(
                    "💬 Discord",
                    "DISCORD_LINK"
                )
            ],
            [
                Markup.button.url(
                    "💻 GitHub",
                    "GITHUB_LINK"
                )
            ]
        ])
    );

});

// YORDAM
bot.hears("ℹ️ Yordam", async (ctx) => {
    await ctx.reply("📖 Kitoblarni tanlang va foydalaning.");
});

// ADMIN

async function openAdmin(ctx) {

    await ctx.reply(
`👑 Admin Panel

Kerakli bo'limni tanlang 👇`,
        Markup.inlineKeyboard([
            [
                Markup.button.callback("➕ Kitob qo'shish", "add_book")
            ],
            [
                Markup.button.callback("✏️ Kitob tahrirlash", "edit_book")
            ],
            [
                Markup.button.callback("🗑 Kitob o'chirish", "delete_book")
            ],
            [
                Markup.button.callback("📢 Xabar yuborish", "broadcast")
            ],
            [
                Markup.button.callback("📊 Statistika", "stats")
            ],
            [
                Markup.button.callback("🏠 Asosiy menyu", "main_menu")
            ]
        ])
    );
}

bot.hears("👑 Admin", async (ctx) => {

    if (String(ctx.from.id) !== ADMIN_ID) return;

    await ctx.reply(
        "👑 Admin rejimi",
        Markup.keyboard([
            ["➕ Kitob qo'shish"],
            ["✏️ Kitob tahrirlash"],
            ["🗑 Kitob o'chirish"],
            ["📢 Xabar yuborish"],
            ["📊 Statistika"],
            ["🏠 Asosiy menyu"]
        ]).resize()
    );
});

bot.command("admin", async (ctx) => {
    if (String(ctx.from.id) !== ADMIN_ID) return;
    await openAdmin(ctx);
});

bot.action("stats", async (ctx) => {

    const users = loadUsers();
    const db = loadDB();

    let ratings = 0;

    Object.values(db.books || {}).forEach(book => {
        ratings += book.votes || 0;
    });

    await ctx.reply(
`📊 Statistika

👥 Users: ${Object.keys(users).length}
📚 Books: ${Object.keys(db.books || {}).length}
⭐ Ratings: ${ratings}`
    );

});

bot.hears("🏠 Asosiy menyu", async (ctx) => {

    const buttons = [
        ["📚 Kitoblar"],
        ["🌐 Havolalar", "💰 Donat"],
        ["ℹ️ Yordam"]
    ];

    if (String(ctx.from.id) === ADMIN_ID) {
        buttons.push(["👑 Admin"]);
    }

    await ctx.reply(
        "🏠 Asosiy menyu",
        Markup.keyboard(buttons).resize()
    );
});

// KITOB QO'SHISH
bot.hears("➕ Kitob qo'shish", async (ctx) => {

    adminState[ctx.from.id] = {
        step: "title"
    };

    return ctx.reply(
    "📖 Kitob nomini yuboring:",
    Markup.keyboard([
        ["❌ Bekor qilish"]
    ]).resize()
);
});

bot.on("text", async (ctx, next) => {

    const state = adminState[ctx.from.id];

    if (ctx.message.text === "❌ Bekor qilish") {

        delete adminState[ctx.from.id];

        return ctx.reply(
            "✅ Jarayon bekor qilindi.",
            Markup.keyboard([
                ["📚 Kitoblar"],
                ["🌐 Havolalar"],
                ["ℹ️ Yordam"],
                ["👑 Admin"]
            ]).resize()
        );
    }

    if (!state) return next();

    // qolgan step lar...
    bot.on("text", async (ctx, next) => {

    const state = adminState[ctx.from.id];

    if (!state) return next();

    if (state.step === "search_book") {

        const db = loadDB();

        const query = ctx.message.text.toLowerCase();

        const books = Object.entries(db.books)
            .filter(([id, book]) =>
                book.title.toLowerCase().includes(query)
            );

        delete adminState[ctx.from.id];

        if (!books.length) {
            return ctx.reply("❌ Kitob topilmadi.");
        }

        const buttons = books.map(([id, book]) => [
            Markup.button.callback(
                `📖 ${book.title}`,
                `book_${id}`
            )
        ]);

        return ctx.reply(
            "📚 Topilgan kitoblar:",
            Markup.inlineKeyboard(buttons)
        );
    }

   if (state.step === "edit_title") {

    const db = loadDB();

    db.books[state.bookId].title =
        ctx.message.text;

    saveDB(db);

    delete adminState[ctx.from.id];

    return ctx.reply(
        "✅ Kitob nomi yangilandi."
    );
}

if (state.step === "edit_desc") {

    const db = loadDB();

    db.books[state.bookId].description =
        ctx.message.text;

    saveDB(db);

    delete adminState[ctx.from.id];

    return ctx.reply(
        "✅ Tavsif yangilandi."
    );
}

bot.action(/edit_desc_(.+)/, async (ctx) => {

    adminState[ctx.from.id] = {
        step: "edit_desc",
        bookId: ctx.match[1]
    };

    await ctx.reply(
        "📝 Yangi tavsif yuboring:"
    );
});

    if (!state) return next();

    if (state.step === "title") {

        state.title = ctx.message.text;
        state.step = "language";

        return ctx.reply(
            "🌍 Kitob tilini kiriting:"
        );
    }

    if (state.step === "language") {

        state.language = ctx.message.text;
        state.step = "category";

        return ctx.reply(
            "📂 Kategoriya kiriting:"
        );
    }

    if (state.step === "category") {

        state.category = ctx.message.text;
        state.step = "description";

        return ctx.reply(
            "📝 Kitob haqida yozing:"
        );
    }

    if (state.step === "description") {

        state.description = ctx.message.text;
        state.step = "photo";

        return ctx.reply(
            "🖼 Rasm yuboring:"
        );
    }

    return next();
});
});


// RASM
bot.on("photo", async (ctx, next) => {

    if (String(ctx.from.id) !== ADMIN_ID) return;

    const state = adminState[ctx.from.id];

    if (!state) return next();

    if (state.step === "edit_photo") {

        const db = loadDB();

        db.books[state.bookId].photo =
            ctx.message.photo.at(-1).file_id;

        saveDB(db);

        delete adminState[ctx.from.id];

        return ctx.reply("✅ Rasm yangilandi.");
    }

    if (state.step !== "photo") {
        return next();
    }

    state.photo =
        ctx.message.photo[
            ctx.message.photo.length - 1
        ].file_id;

    state.step = "pdf";

    return ctx.reply("📄 PDF yuboring:");
});

// PDF
bot.on("document", async (ctx, next) => {
    if (String(ctx.from.id) !== ADMIN_ID) return;
    const state = adminState[ctx.from.id];

    if (!state || state.step !== "pdf") {
        return next();
    }

    const db = loadDB();

    const id = Date.now().toString();

    db.books[id] = {
    title: state.title,
    language: state.language,
    category: state.category,
    description: state.description,
    photo: state.photo,
    pdf: ctx.message.document.file_id,
    rating: 0,
    votes: 0,
    raters: {}
};

    saveDB(db);

    delete adminState[ctx.from.id];

    return ctx.reply("✅ Kitob qo'shildi.");
});
bot.action("broadcast", async (ctx) => {
    if (String(ctx.from.id) !== ADMIN_ID) return;
    adminState[ctx.from.id] = {
        step: "broadcast"
    };

    await ctx.reply(
    "📢 Yuboriladigan xabarni yozing:",
    Markup.keyboard([
        ["❌ Bekor qilish"]
    ]).resize()
);
});

// KITOBLAR
bot.hears("📚 Kitoblar", async (ctx) => {

    const db = loadDB();

    const books = Object.entries(db.books);

    if (!books.length) {
        return ctx.reply("📭 Kitob yo'q.");
    }

    for (const [id, book] of books) {

        await ctx.replyWithPhoto(
            book.photo,
            {
                caption:
`📖 ${book.title}

⭐ Reyting: ${book.rating || 0}
👥 Baholar: ${book.votes || 0}`,
                reply_markup: {
                    inline_keyboard: [
                        [
                            {
                                text: "📖 Kitob haqida",
                                callback_data: `info_${id}`
                            }
                        ],
                        [
                            {
                                text: "📥 PDF olish",
                                callback_data: `pdf_${id}`
                            }
                        ]
                    ]
                }
            }
        );
    }
});


bot.hears("🏆 Top Kitoblar", async (ctx) => {

    const db = loadDB();

    const books = Object.entries(db.books);

    if (!books.length) {
        return ctx.reply(
            "📭 Hozircha kitoblar mavjud emas."
        );
    }

    const sortedBooks = books.sort(
        (a, b) =>
            (b[1].rating || 0) -
            (a[1].rating || 0)
    );

    const buttons = sortedBooks
        .slice(0, 10)
        .map(([id, book]) => [
            Markup.button.callback(
                `🏆 ${book.title} ⭐ ${book.rating || 0}`,
                `book_${id}`
            )
        ]);

    await ctx.reply(
        "🏆 Eng yaxshi kitoblar:",
        Markup.inlineKeyboard(buttons)
    );

});

// KITOB
bot.action("back_books", async (ctx) => {

    const db = loadDB();

    const books = Object.entries(db.books);

    const buttons = books.map(([id, book]) => [
        Markup.button.callback(
            book.title,
            `book_${id}`
        )
    ]);

    await ctx.reply(
        "📚 Kitoblar:",
        Markup.inlineKeyboard(buttons)
    );
});

bot.action("home", async (ctx) => {

    await ctx.reply(
        "🏠 Bosh menyu",
        Markup.keyboard([
            ["📚 Kitoblar"],
            ["🌐 Havolalar"],
            ["ℹ️ Yordam"]
        ]).resize()
    );

});

// PDF OLISH
bot.action(/pdf_(.+)/, async (ctx) => {

    const id = ctx.match[1];

    const db = loadDB();

    const book = db.books[id];

    if (!book) return;

    await ctx.replyWithDocument(book.pdf);

    const userId = String(ctx.from.id);

if (!book.raters) {
    book.raters = {};
}

if (!book.raters[userId]) {
    return ctx.reply(
        "⭐ Kitobni baholang:",
        Markup.inlineKeyboard([
            [
                Markup.button.callback("⭐1", `rate_${id}_1`),
                Markup.button.callback("⭐2", `rate_${id}_2`),
                Markup.button.callback("⭐3", `rate_${id}_3`),
                Markup.button.callback("⭐4", `rate_${id}_4`),
                Markup.button.callback("⭐5", `rate_${id}_5`)
            ]
        ])
    );
}
});

// O'CHIRISH
bot.action("delete_book", async (ctx) => {

    const db = loadDB();

    const books = Object.entries(db.books);

    if (!books.length) {
        return ctx.reply("📭 Kitob yo'q.");
    }

    const buttons = books.map(([id, book]) => [
        Markup.button.callback(
            `🗑 ${book.title}`,
            `remove_${id}`
        )
    ]);

    await ctx.reply(
        "O'chirish uchun tanlang:",
        Markup.inlineKeyboard(buttons)
    );
});

bot.action("edit_book", async (ctx) => {

    const db = loadDB();

    const books = Object.entries(db.books);

    if (!books.length) {
        return ctx.reply("📭 Kitoblar mavjud emas.");
    }

    const buttons = books.map(([id, book]) => [
        Markup.button.callback(
            book.title,
            `edit_${id}`
        )
    ]);

    await ctx.reply(
        "✏️ Tahrirlanadigan kitobni tanlang:",
        Markup.inlineKeyboard(buttons)
    );
    bot.action("edit_book", async (ctx) => {

    const db = loadDB();

    const books = Object.entries(db.books);

    if (!books.length) {
        return ctx.reply("📭 Kitoblar mavjud emas.");
    }

    const buttons = books.map(([id, book]) => [
        Markup.button.callback(
            book.title,
            `edit_${id}`
        )
    ]);

    await ctx.reply(
        "✏️ Tahrirlanadigan kitobni tanlang:",
        Markup.inlineKeyboard(buttons)
    );
});
bot.action(/edit_(.+)/, async (ctx) => {

    const bookId = ctx.match[1];

    adminState[ctx.from.id] = {
        step: "choose_edit",
        bookId
    };

    await ctx.reply(
        "✏️ Nimani o'zgartirmoqchisiz?",
        Markup.inlineKeyboard([
            [
                Markup.button.callback(
                    "📖 Nomi",
                    `edit_title_${bookId}`
                )
            ],
            [
                Markup.button.callback(
                    "📝 Tavsif",
                    `edit_desc_${bookId}`
                )
            ],
            [
                Markup.button.callback(
                    "🖼 Rasm",
                    `edit_photo_${bookId}`
                )
            ],
            [
                Markup.button.callback(
                    "📄 PDF",
                    `edit_pdf_${bookId}`
                )
            ]
        ])
    );
});
});



bot.action(/remove_(.+)/, async (ctx) => {

    const id = ctx.match[1];

    const db = loadDB();

    delete db.books[id];

    saveDB(db);

    await ctx.editMessageText("✅ O'chirildi.");
});
bot.action(/rate_(.+)_(\d)/, async (ctx) => {

    const id = ctx.match[1];
    const stars = Number(ctx.match[2]);

    const db = loadDB();

    const book = db.books[id];

    if (!book) return;

    if (!book.raters) {
        book.raters = {};
    }

    if (book.raters[ctx.from.id]) {
        return ctx.answerCbQuery(
            "Siz allaqachon baholagansiz ⭐"
        );
    }

    book.raters[ctx.from.id] = stars;

    book.rating =
        (
            (book.rating || 0) *
            (book.votes || 0)
            + stars
        ) /
        ((book.votes || 0) + 1);

    book.rating =
        Number(book.rating.toFixed(1));

    book.votes =
        (book.votes || 0) + 1;

    saveDB(db);

    await ctx.editMessageText(
        `✅ Rahmat!\n\nSiz ${stars} ⭐ berdingiz.`
    );
});

const express = require("express");

const app = express();

app.get("/", (req, res) => {
    res.send("Polygo Bot Online 🚀");
});

const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
    console.log(`Web server running on ${PORT}`);
});


bot.launch();

console.log("✅ Bot ishga tushdi");

