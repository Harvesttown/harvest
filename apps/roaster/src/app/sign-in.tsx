import { space } from "@harvesttown/ui";
import { loginSchema } from "@harvesttown/validation";
import { useState } from "react";
import { Image, KeyboardAvoidingView, Platform, View } from "react-native";
import { AppText, Button, ErrorMessage, Screen, TextField } from "@/components/ui";
import { useAuth } from "@/lib/auth";

type FieldErrors = { email?: string; password?: string };

export default function SignIn() {
  const { signIn } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit() {
    setError(null);
    const parsed = loginSchema.safeParse({ email, password });
    if (!parsed.success) {
      const errors: FieldErrors = {};
      for (const issue of parsed.error.issues) {
        const field = issue.path[0];
        if ((field === "email" || field === "password") && !errors[field]) {
          errors[field] = issue.message;
        }
      }
      setFieldErrors(errors);
      return;
    }
    setFieldErrors({});
    setBusy(true);
    const message = await signIn(parsed.data.email, parsed.data.password);
    setBusy(false);
    if (message) setError(message);
  }

  return (
    <KeyboardAvoidingView
      style={{ flex: 1 }}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <Screen edges={["top", "bottom"]}>
        <View
          style={{
            flex: 1,
            justifyContent: "center",
            gap: space.lg,
            maxWidth: 440,
            width: "100%",
            alignSelf: "center",
          }}
        >
          <Image
            source={require("../../assets/logo.jpg")}
            accessibilityIgnoresInvertColors
            accessibilityLabel="Harvesttown"
            style={{ width: 96, height: 90, borderRadius: 20, alignSelf: "center" }}
          />
          <View style={{ gap: space.xs, alignItems: "center" }}>
            <AppText variant="heading" weight="bold" accessibilityRole="header">
              Log in
            </AppText>
            <AppText tone="muted" style={{ textAlign: "center" }}>
              Reserve green coffee from our farm lots.
            </AppText>
          </View>

          {error ? <ErrorMessage>{error}</ErrorMessage> : null}

          <TextField
            label="Email"
            value={email}
            onChangeText={setEmail}
            error={fieldErrors.email}
            autoCapitalize="none"
            autoComplete="email"
            keyboardType="email-address"
            textContentType="username"
            returnKeyType="next"
          />
          <TextField
            label="Password"
            value={password}
            onChangeText={setPassword}
            error={fieldErrors.password}
            secureTextEntry
            autoComplete="current-password"
            textContentType="password"
            returnKeyType="go"
            onSubmitEditing={submit}
          />
          <Button label="Log in" onPress={submit} loading={busy} />
          <AppText variant="caption" tone="muted" style={{ textAlign: "center" }}>
            New roasters are invited by Harvesttown. Ask us if you need a login.
          </AppText>
        </View>
      </Screen>
    </KeyboardAvoidingView>
  );
}
