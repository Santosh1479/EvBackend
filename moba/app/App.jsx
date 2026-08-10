import React, { Suspense, lazy } from "react";
import { NavigationContainer } from "@react-navigation/native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { ThemeProvider } from "../context/ThemeContext";
import { View, ActivityIndicator } from "react-native";
import "../global.css";

//  CRITICAL SCREENS - Load immediately
import SplashScreen from "./SplashScreen";
import Login from "./Login";

//  LAZY LOAD - All other screens for faster initial load
const Register = lazy(() => import("./Register"));
const ForgotPassword = lazy(() => import("./Forgot_pass"));
const Onboarding = lazy(() => import("./(student)/Onboarding"));
const StudentHome = lazy(() => import("./(student)/home"));
const NotVerified = lazy(() => import("./(student)/NotVerified"));
const HOD_Profile = lazy(() => import("./(Head_of_Department)/hod_profile"));
const PlacementOfficerHome = lazy(() => import("./(Placement_Officer)/PlaceOffice_home"));
const Notification = lazy(() => import("./(student)/Notification"));
const ApproveSignup = lazy(() => import("./(Head_of_Department)/approve_signup"));
const StudProfEdit = lazy(() => import("./(Head_of_Department)/stud_prof_edit"));
const DriveEdits = lazy(() => import("./(Placement_Officer)/DriveEdits"));
const DeptDrives = lazy(() => import("./(Head_of_Department)/DeptDrives"));
const Profile = lazy(() => import("./Profile"));
const AdminLogin = lazy(() => import("./(Admin)/adminLogin"));
const AdminHome = lazy(() => import("./(Admin)/adminHome"));
const Test = lazy(() => import("./(student)/Test"));
const Results = lazy(() => import("./(student)/Results"));
const LiveTest = lazy(() => import("./(student)/live_test"));
const Students = lazy(() => import("./(Placement_Officer)/Students"));
const StudentReport = lazy(() => import("./(Placement_Officer)/StudentReport"));
const ClassMonitor = lazy(() => import("./(student)/class_moniter"));
const AuthorizedStudent = lazy(() => import("./(student)/Authorized_Student"));
const VerifiedStudents = lazy(() => import("./(Head_of_Department)/verified_stud"));
const CR_VerifiedStudents = lazy(() => import("./(Head_of_Department)/CR_verified_stud"));
const DriveEnroll = lazy(() => import("./(student)/driveEnroll"));
const Analytics = lazy(() => import("./(Placement_Officer)/Analytics"));

const Stack = createNativeStackNavigator();

//  LOADING FALLBACK - Lightweight and fast
const LoadingFallback = () => {
  const { theme } = React.useContext(ThemeProvider);
  return (
    <View
      style={{
        flex: 1,
        justifyContent: "center",
        alignItems: "center",
        backgroundColor: theme?.background || "#FFFFFF",
      }}
    >
      <ActivityIndicator size="large" color={theme?.accent || "#3B82F6"} />
    </View>
  );
};

//  OPTIMIZED SCREEN WRAPPER - Adds Suspense to lazy loaded screens
const LazyScreen = ({ component: Component, ...props }) => (
  <Suspense fallback={<LoadingFallback />}>
    <Component {...props} />
  </Suspense>
);

export default function App() {
  //  NAVIGATION CONTAINER CONFIG - Faster transitions
  const navigationConfig = {
    animation: 'default', // Use native animations
    presentation: 'card',
    animationDuration: 200, // Faster animation (default is 350ms)
  };

  return (
    <ThemeProvider>
      <NavigationContainer
        //  OPTIMIZE NAVIGATION PERFORMANCE
        documentTitle={{
          enabled: false,
        }}
        //  FASTER INITIAL RENDER
        fallback={<LoadingFallback />}
        onUnhandledAction={(action) => {
          try {
            console.warn('[Navigation] Unhandled action:', action);
            console.trace('[Navigation] trace for unhandled action');
          } catch (e) {
            console.warn('[Navigation] failed to log unhandled action', e);
          }
        }}
      >
        <Stack.Navigator
          screenOptions={{
            headerShown: false,
            //  INSTANT ANIMATIONS - Native performance
            animation: "slide_from_right",
            animationDuration: 200, // Reduced from default 350ms
            
            //  GESTURE OPTIMIZATION
            gestureEnabled: false,
            fullScreenGestureEnabled: false,
            
            //  PERFORMANCE OPTIMIZATION
            freezeOnBlur: true, // Freeze inactive screens
            lazy: true, // Only render when focused
            
            //  MEMORY OPTIMIZATION
            detachPreviousScreen: true, // Remove previous screen from memory
            
            //  FASTER TRANSITIONS
            animationTypeForReplace: 'push',
            presentation: 'card',
          }}
          initialRouteName="Splash"
        >
          {/*  CRITICAL SCREENS - No lazy loading */}
          <Stack.Screen
            name="Splash"
            component={SplashScreen}
            options={{
              animation: "none",
              gestureEnabled: false,
              animationDuration: 0,
            }}
          />
          <Stack.Screen
            name="Login"
            component={Login}
            options={{
              animation: "fade",
              animationDuration: 150,
              gestureEnabled: false,
            }}
          />

          {/*  LAZY LOADED SCREENS - Faster initial load */}
          <Stack.Screen
            name="Register"
            options={{ animation: "slide_from_bottom", animationDuration: 200 }}
          >
            {(props) => <LazyScreen component={Register} {...props} />}
          </Stack.Screen>

          <Stack.Screen
            name="AdminLogin"
            options={{ animation: "fade_from_bottom", animationDuration: 180 }}
          >
            {(props) => <LazyScreen component={AdminLogin} {...props} />}
          </Stack.Screen>

          <Stack.Screen
            name="Forgot_pass"
            options={{ animation: "slide_from_bottom", animationDuration: 200 }}
          >
            {(props) => <LazyScreen component={ForgotPassword} {...props} />}
          </Stack.Screen>

          <Stack.Screen
            name="Onboarding"
            options={{ animation: "fade", animationDuration: 150 }}
          >
            {(props) => <LazyScreen component={Onboarding} {...props} />}
          </Stack.Screen>

          <Stack.Screen
            name="StudentHome"
            options={{ animation: "fade", animationDuration: 150 }}
          >
            {(props) => <LazyScreen component={StudentHome} {...props} />}
          </Stack.Screen>

          <Stack.Screen
            name="NotVerified"
            options={{ animation: "fade", animationDuration: 150 }}
          >
            {(props) => <LazyScreen component={NotVerified} {...props} />}
          </Stack.Screen>

          <Stack.Screen
            name="HODHome"
            options={{ animation: "fade", animationDuration: 150 }}
          >
            {(props) => <LazyScreen component={HOD_Profile} {...props} />}
          </Stack.Screen>

          <Stack.Screen
            name="ApproveSignup"
            options={{ animation: "slide_from_right", animationDuration: 200 }}
          >
            {(props) => <LazyScreen component={ApproveSignup} {...props} />}
          </Stack.Screen>

          <Stack.Screen
            name="EditStudent"
            options={{ animation: "slide_from_right", animationDuration: 200 }}
          >
            {(props) => <LazyScreen component={StudProfEdit} {...props} />}
          </Stack.Screen>

          <Stack.Screen
            name="driveEnroll"
            options={{ animation: "slide_from_right", animationDuration: 200 }}
          >
            {(props) => <LazyScreen component={DriveEnroll} {...props} />}
          </Stack.Screen>

          <Stack.Screen
            name="PlacementOfficerHome"
            options={{ animation: "fade", animationDuration: 150 }}
          >
            {(props) => <LazyScreen component={PlacementOfficerHome} {...props} />}
          </Stack.Screen>

          <Stack.Screen
            name="Analytics"
            options={{ animation: "slide_from_right", animationDuration: 200 }}
          >
            {(props) => <LazyScreen component={Analytics} {...props} />}
          </Stack.Screen>

          <Stack.Screen
            name="Notification"
            options={{ animation: "slide_from_right", animationDuration: 200 }}
          >
            {(props) => <LazyScreen component={Notification} {...props} />}
          </Stack.Screen>

          <Stack.Screen
            name="DriveEdits"
            options={{ animation: "slide_from_right", animationDuration: 200 }}
          >
            {(props) => <LazyScreen component={DriveEdits} {...props} />}
          </Stack.Screen>

          <Stack.Screen
            name="DeptDrives"
            options={{ animation: "slide_from_right", animationDuration: 200 }}
          >
            {(props) => <LazyScreen component={DeptDrives} {...props} />}
          </Stack.Screen>

          <Stack.Screen
            name="Profile"
            options={{ animation: "slide_from_right", animationDuration: 200 }}
          >
            {(props) => <LazyScreen component={Profile} {...props} />}
          </Stack.Screen>

          <Stack.Screen
            name="Test"
            options={{ animation: "slide_from_right", animationDuration: 200 }}
          >
            {(props) => <LazyScreen component={Test} {...props} />}
          </Stack.Screen>

          <Stack.Screen
            name="Results"
            options={{ animation: "slide_from_right", animationDuration: 200 }}
          >
            {(props) => <LazyScreen component={Results} {...props} />}
          </Stack.Screen>

          <Stack.Screen
            name="live_test"
            options={{ animation: "fade", animationDuration: 150 }}
          >
            {(props) => <LazyScreen component={LiveTest} {...props} />}
          </Stack.Screen>

          <Stack.Screen
            name="AdminHome"
            options={{ animation: "fade", animationDuration: 150 }}
          >
            {(props) => <LazyScreen component={AdminHome} {...props} />}
          </Stack.Screen>

          <Stack.Screen
            name="Students"
            options={{ animation: "slide_from_right", animationDuration: 200 }}
          >
            {(props) => <LazyScreen component={Students} {...props} />}
          </Stack.Screen>

          <Stack.Screen
            name="StudentReport"
            options={{ animation: "slide_from_right", animationDuration: 200 }}
          >
            {(props) => <LazyScreen component={StudentReport} {...props} />}
          </Stack.Screen>

          <Stack.Screen
            name="class_moniter"
            options={{ animation: "slide_from_right", animationDuration: 200 }}
          >
            {(props) => <LazyScreen component={ClassMonitor} {...props} />}
          </Stack.Screen>

          <Stack.Screen
            name="Authorized_Student"
            options={{ animation: "slide_from_right", animationDuration: 200 }}
          >
            {(props) => <LazyScreen component={AuthorizedStudent} {...props} />}
          </Stack.Screen>

          <Stack.Screen
            name="VerifiedStudents"
            options={{ animation: "slide_from_right", animationDuration: 200 }}
          >
            {(props) => <LazyScreen component={VerifiedStudents} {...props} />}
          </Stack.Screen>

          <Stack.Screen
            name="CR_VerifiedStudents"
            options={{ animation: "slide_from_right", animationDuration: 200 }}
          >
            {(props) => <LazyScreen component={CR_VerifiedStudents} {...props} />}
          </Stack.Screen>
        </Stack.Navigator>
      </NavigationContainer>
    </ThemeProvider>
  );
}