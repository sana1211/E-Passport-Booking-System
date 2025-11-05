import { useOtpActions } from "../hooks/useOtpActions";

/*
  OtpActions render-prop component.

  Usage example (optional):
    <OtpActions
      getEmail={() => email}
      getMobile={() => mobile}
      getOtp={() => otp}
      onVerified={() => setVerified(true)}
    >
      {({ handleSendEmail, handleSendSms, handleVerify, loading, msg }) => null}
    </OtpActions>

  If you don't need a component, import and use the hook directly:
    const { handleSendEmail, handleSendSms, handleVerify, loading, msg } =
      useOtpActions({ getEmail: ..., getMobile: ..., getOtp: ..., onVerified: ... });
*/
export default function OtpActions(props) {
  const ctx = useOtpActions(props);
  return typeof props.children === "function" ? props.children(ctx) : null;
}
