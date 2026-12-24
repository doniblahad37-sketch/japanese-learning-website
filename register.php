<?php
require_once "connect.php";

mysqli_set_charset($conn, "utf8mb4");

$username = "";
$email = "";
$error = "";
$success = "";

function cleanOutput($value)
{
    return htmlspecialchars($value, ENT_QUOTES, "UTF-8");
}

if ($_SERVER["REQUEST_METHOD"] === "POST") {
    $username = trim($_POST["username"] ?? "");
    $email = strtolower(trim($_POST["email"] ?? ""));
    $password = $_POST["password"] ?? "";
    $confirmPassword = $_POST["confirm_password"] ?? "";

    if ($username === "" || $email === "" || $password === "" || $confirmPassword === "") {
        $error = "Please fill in all fields.";
    } elseif (strlen($username) < 3 || strlen($username) > 50) {
        $error = "Username must be between 3 and 50 characters.";
    } elseif (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
        $error = "Please enter a valid email address.";
    } elseif (strlen($password) < 8) {
        $error = "Password must be at least 8 characters.";
    } elseif ($password !== $confirmPassword) {
        $error = "Passwords do not match.";
    } else {
        $checkSql = "SELECT id, username, email FROM users WHERE username = ? OR email = ? LIMIT 1";
        $checkStmt = mysqli_prepare($conn, $checkSql);

        if (!$checkStmt) {
            $error = "Something went wrong. Please try again.";
        } else {
            mysqli_stmt_bind_param($checkStmt, "ss", $username, $email);
            mysqli_stmt_execute($checkStmt);
            $result = mysqli_stmt_get_result($checkStmt);

            if ($existingUser = mysqli_fetch_assoc($result)) {
                if (strcasecmp($existingUser["username"], $username) === 0) {
                    $error = "That username is already being used.";
                } elseif (strcasecmp($existingUser["email"], $email) === 0) {
                    $error = "That email address is already registered.";
                }
            } else {
                $hashedPassword = password_hash($password, PASSWORD_DEFAULT);

                if ($hashedPassword === false) {
                    $error = "Could not create your account. Please try again.";
                } else {
                    $insertSql = "INSERT INTO users (username, email, password) VALUES (?, ?, ?)";
                    $insertStmt = mysqli_prepare($conn, $insertSql);

                    if (!$insertStmt) {
                        $error = "Something went wrong. Please try again.";
                    } else {
                        mysqli_stmt_bind_param(
                            $insertStmt,
                            "sss",
                            $username,
                            $email,
                            $hashedPassword
                        );

                        if (mysqli_stmt_execute($insertStmt)) {
                            $success = "Account created successfully!";
                            $username = "";
                            $email = "";
                        } else {
                            $error = "Could not create your account. Please try again.";
                        }

                        mysqli_stmt_close($insertStmt);
                    }
                }
            }

            mysqli_stmt_close($checkStmt);
        }
    }
}
?>

<!DOCTYPE html>
<html lang="en">

<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">

    <title>Create Account | LANGJAP</title>

    <link rel="stylesheet" href="common.css">

    <style>
        .auth-page {
            min-height: calc(100vh - 72px);
            padding: 65px 0 20px;
        }

        .auth-wrapper {
            width: min(460px, calc(100% - 32px));
            margin: 0 auto;
        }

        .auth-heading {
            margin-bottom: 24px;
            text-align: center;
        }

        .auth-heading h1 {
            margin: 5px 0 8px;
            font-size: clamp(2rem, 5vw, 2.8rem);
            line-height: 1.15;
        }

        .auth-heading p:last-child {
            margin: 0;
            color: var(--muted);
            font-size: 0.92rem;
        }

        .page-eyebrow {
            margin: 0;
            color: var(--primary);
            font-size: 0.74rem;
            font-weight: 800;
            letter-spacing: 0.14em;
        }

        .auth-card {
            padding: 28px;
            border: 1px solid var(--border);
            border-radius: var(--radius-md);
            background: var(--surface);
            box-shadow: var(--shadow-sm);
        }

        .form-group {
            margin-bottom: 17px;
        }

        .form-group label {
            margin-bottom: 6px;
            display: block;
            color: var(--text);
            font-size: 0.84rem;
            font-weight: 800;
        }

        .form-group input {
            min-height: 48px;
            padding: 11px 13px;
        }

        .password-help {
            margin: 6px 0 0;
            color: var(--muted);
            font-size: 0.75rem;
        }

        .auth-message {
            margin-bottom: 18px;
            padding: 11px 13px;
            border-radius: 10px;
            font-size: 0.84rem;
            font-weight: 700;
        }

        .auth-error {
            border: 1px solid rgba(185, 74, 72, 0.25);
            background: rgba(185, 74, 72, 0.08);
            color: var(--accent);
        }

        .auth-success {
            border: 1px solid rgba(79, 122, 87, 0.25);
            background: rgba(79, 122, 87, 0.09);
            color: var(--success);
        }

        .register-button {
            width: 100%;
            margin-top: 5px;
        }

        .auth-bottom {
            margin: 20px 0 0;
            text-align: center;
            color: var(--muted);
            font-size: 0.84rem;
        }

        .auth-bottom a {
            color: var(--primary);
            font-weight: 800;
        }

        .auth-bottom a:hover {
            text-decoration: underline;
        }

        @media (max-width: 520px) {
            .auth-page {
                padding-top: 40px;
            }

            .auth-card {
                padding: 22px 18px;
            }
        }
    </style>
</head>

<body>

    <header class="site-header">

        <nav class="navbar" aria-label="Main navigation">

            <a class="logo" href="index.html">
                LANGJAP
            </a>

            <button
                class="nav-toggle"
                type="button"
                aria-label="Open navigation menu"
                aria-expanded="false">
                <span class="nav-toggle-lines">
                    <span></span>
                    <span></span>
                    <span></span>
                </span>
            </button>

            <ul class="nav-links">
                <li>
                    <a href="index.html">Home</a>
                </li>

                <li>
                    <a href="kanji.html">Learn Kanji</a>
                </li>

                <li>
                    <a href="quiz.html">Quiz</a>
                </li>

                <li>
                    <a href="reallife.html">Real Life</a>
                </li>

                <li>
                    <a href="progress.html">Progress</a>
                </li>
            </ul>

            <a class="login-btn" href="login.php">
                Login
            </a>

        </nav>

    </header>


    <main class="auth-page">

        <div class="auth-wrapper">

            <div class="auth-heading">

                <p class="page-eyebrow">
                    JOIN LANGJAP
                </p>

                <h1>
                    Create Account
                </h1>

                <p>
                    Create an account to start building your personal Japanese learning progress.
                </p>

            </div>


            <section class="auth-card">

                <?php if ($error !== ""): ?>

                    <div class="auth-message auth-error">
                        <?php echo cleanOutput($error); ?>
                    </div>

                <?php endif; ?>


                <?php if ($success !== ""): ?>

                    <div class="auth-message auth-success">
                        <?php echo cleanOutput($success); ?>
                    </div>

                <?php endif; ?>


                <form method="post" action="register.php">

                    <div class="form-group">

                        <label for="username">
                            Username
                        </label>

                        <input
                            type="text"
                            id="username"
                            name="username"
                            value="<?php echo cleanOutput($username); ?>"
                            placeholder="Choose a username"
                            maxlength="50"
                            autocomplete="username"
                            required>

                    </div>


                    <div class="form-group">

                        <label for="email">
                            Email
                        </label>

                        <input
                            type="email"
                            id="email"
                            name="email"
                            value="<?php echo cleanOutput($email); ?>"
                            placeholder="example@email.com"
                            maxlength="100"
                            autocomplete="email"
                            required>

                    </div>


                    <div class="form-group">

                        <label for="password">
                            Password
                        </label>

                        <input
                            type="password"
                            id="password"
                            name="password"
                            placeholder="Create a password"
                            minlength="8"
                            autocomplete="new-password"
                            required>

                        <p class="password-help">
                            Use at least 8 characters.
                        </p>

                    </div>


                    <div class="form-group">

                        <label for="confirm-password">
                            Confirm Password
                        </label>

                        <input
                            type="password"
                            id="confirm-password"
                            name="confirm_password"
                            placeholder="Enter your password again"
                            minlength="8"
                            autocomplete="new-password"
                            required>

                    </div>


                    <button
                        type="submit"
                        class="btn btn-primary register-button">
                        Create Account
                    </button>

                </form>


                <p class="auth-bottom">
                    Already have an account?
                    <a href="login.php">Login</a>
                </p>

            </section>

        </div>

    </main>


    <footer class="site-footer">

        <div class="footer-inner">

            <div>
                <strong>LANGJAP</strong>
                <br>
                Learn practical Japanese step by step.
            </div>

            <div class="footer-links">
                <a href="kanji.html">Kanji</a>
                <a href="quiz.html">Quiz</a>
                <a href="reallife.html">Real Life</a>
                <a href="progress.html">Progress</a>
            </div>

        </div>

    </footer>


    <script src="common.js"></script>

</body>

</html>